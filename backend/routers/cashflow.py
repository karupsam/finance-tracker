from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import List, Optional
from datetime import date, datetime
import models, database
from pydantic import BaseModel
import pdfplumber
import io
import re
from google import genai
from dotenv import load_dotenv
import os

load_dotenv() # Load env vars from .env

router = APIRouter(
    prefix="/cashflow",
    tags=["cashflow"],
)

# --- Pydantic Models ---

class BankAccountCreate(BaseModel):
    name: str
    type: str

class BankAccountResponse(BankAccountCreate):
    id: int
    current_balance: Optional[float] = 0.0
    last_updated: Optional[datetime] = None
    class Config:
        orm_mode = True

class TransactionCreate(BaseModel):
    date: date
    description: str
    amount: float
    category: Optional[str] = None
    type: str # "income" or "expense"

class TransactionResponse(TransactionCreate):
    id: int
    bank_statement_id: Optional[int]
    account_name: Optional[str] = None
    class Config:
        orm_mode = True

class BankStatementResponse(BaseModel):
    id: int
    filename: str
    upload_date: date
    account_id: Optional[int]
    class Config:
        orm_mode = True

# --- Bank Account Endpoints ---

@router.post("/accounts", response_model=BankAccountResponse)
def create_account(account: BankAccountCreate, db: Session = Depends(database.get_db)):
    db_account = models.BankAccount(**account.dict())
    db.add(db_account)
    db.commit()
    db.refresh(db_account)
    return db_account

@router.get("/accounts", response_model=List[BankAccountResponse])
def read_accounts(db: Session = Depends(database.get_db)):
    return db.query(models.BankAccount).all()

# --- Transaction Endpoints (Unified) ---

@router.get("/transactions", response_model=List[TransactionResponse])
def read_transactions(
    skip: int = 0, 
    limit: int = 100, 
    account_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    search: Optional[str] = None,
    db: Session = Depends(database.get_db)
):
    query = db.query(models.Transaction)
    
    # Filter by account if specified
    if account_id:
        query = query.join(models.BankStatement).filter(models.BankStatement.account_id == account_id)
        
    # Date filtering
    if start_date:
        query = query.filter(models.Transaction.date >= start_date)
    if end_date:
        query = query.filter(models.Transaction.date <= end_date)
        
    # Search filtering (Description or Category)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                models.Transaction.description.ilike(search_filter),
                models.Transaction.category.ilike(search_filter)
            )
        )
    
    transactions = query.order_by(models.Transaction.date.desc()).offset(skip).limit(limit).all()
    
    # Add account name to each transaction
    result = []
    for tx in transactions:
        tx_dict = {
            "id": tx.id,
            "date": tx.date,
            "description": tx.description,
            "amount": tx.amount,
            "category": tx.category,
            "type": tx.type,
            "bank_statement_id": tx.bank_statement_id,
            "account_name": None
        }
        
        # Get account name if transaction has a statement
        if tx.bank_statement_id:
            statement = db.query(models.BankStatement).filter(models.BankStatement.id == tx.bank_statement_id).first()
            if statement and statement.account_id:
                account = db.query(models.BankAccount).filter(models.BankAccount.id == statement.account_id).first()
                if account:
                    tx_dict["account_name"] = account.name
        
        result.append(tx_dict)
    
    return result

@router.post("/transactions", response_model=TransactionResponse)
def create_manual_transaction(transaction: TransactionCreate, db: Session = Depends(database.get_db)):
    # For manual entry, we don't have a statement ID
    # Ensure amount sign matches type
    amount = abs(transaction.amount)
    if transaction.type == "expense":
        amount = -amount
    else:
        amount = amount
    
    db_transaction = models.Transaction(
        date=transaction.date,
        description=transaction.description,
        amount=amount,
        category=transaction.category,
        type=transaction.type,
        bank_statement_id=None
    )
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

@router.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: int, db: Session = Depends(database.get_db)):
    db_tx = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if not db_tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(db_tx)
    db.commit()
    return {"ok": True}

# --- Statement Upload Endpoint ---

@router.post("/upload", response_model=BankStatementResponse)
async def upload_statement(
    file: UploadFile = File(...), 
    account_id: int = Form(...),
    db: Session = Depends(database.get_db)
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    # Verify account exists
    account = db.query(models.BankAccount).filter(models.BankAccount.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Bank account not found")

    # Check for duplicate PDF
    existing_statement = db.query(models.BankStatement).filter(
        models.BankStatement.filename == file.filename,
        models.BankStatement.account_id == account_id
    ).first()
    if existing_statement:
        raise HTTPException(
            status_code=400, 
            detail=f"This file '{file.filename}' has already been uploaded for this account on {existing_statement.upload_date}"
        )

    content = await file.read()
    
    # Create BankStatement record
    db_statement = models.BankStatement(
        filename=file.filename,
        upload_date=date.today(),
        account_id=account_id
    )
    db.add(db_statement)
    db.commit()
    db.refresh(db_statement)

    # Parse PDF with OpenAI
    print(f"DEBUG: Starting PDF parse for {file.filename}")
    
    # Extract text from all pages
    full_text = ""
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for i, page in enumerate(pdf.pages):
            text = page.extract_text()
            if text:
                full_text += f"--- Page {i+1} ---\n{text}\n"
    
    if not full_text:
        raise HTTPException(status_code=400, detail="Could not extract text from PDF")

    print(f"DEBUG: Extracted {len(full_text)} characters. Sending to Gemini...")

    try:
        # Configure Gemini API with new SDK
        gemini_api_key = os.getenv("GEMINI_API_KEY")
        if not gemini_api_key:
            raise HTTPException(status_code=500, detail="GEMINI_API_KEY not found in environment variables")
        
        # Create client with new google-genai SDK
        client = genai.Client(api_key=gemini_api_key)
        
        prompt = f"""
        You are a financial data extraction assistant. 
        Extract all bank transactions from the following bank statement text.
        Return a JSON object with a key "transactions" containing a list of objects.
        Each transaction object must have:
        - "date": "YYYY-MM-DD" (formatted date)
        - "description": "string" (cleaned description, keep it concise)
        - "amount": number (positive for income/deposit, negative for expense/withdrawal)
        - "type": "income" or "expense"
        - "category": "string" (categorize as one of: Groceries, Transport, Utilities, Entertainment, Bills, Shopping, Dining, Healthcare, Education, Travel, Insurance, Investment, Salary, Other)
        
        Ignore headers, footers, and summary lines. Only extract individual transactions.
        If the year is missing, assume the current year or infer from context if possible, otherwise use 2024.
        Categorize each transaction based on the description intelligently.
        Keep descriptions concise to save space.
        
        Bank Statement Text:
        {full_text}
        
        Return ONLY valid JSON, no additional text.
        """

        # Use Gemini model with new SDK
        # Default to gemini-1.5-flash if env var is not set, but user prefers gemini-2.5-flash
        model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
        print(f"DEBUG: Using Gemini model: {model_name}")
        
        response = client.models.generate_content(
            model=model_name,
            contents=prompt
        )

        result = response.text
        print(f"DEBUG: Gemini Response: {result[:200]}...") # Log first 200 chars
        
        import json
        try:
            # Clean the response - sometimes Gemini wraps JSON in markdown code blocks
            if result.strip().startswith('```json'):
                result = result.strip().removeprefix('```json').removesuffix('```').strip()
            elif result.strip().startswith('```'):
                result = result.strip().removeprefix('```').removesuffix('```').strip()
            
            data = json.loads(result)
        except json.JSONDecodeError as e:
            print(f"DEBUG: Gemini API Error: {e}")
            # Try to salvage partial data by fixing common issues
            try:
                # Sometimes the response is truncated, try to close it
                if not result.strip().endswith('}'):
                    result = result.rstrip() + ']}'
                data = json.loads(result)
            except:
                # If still fails, return empty and log error
                print(f"DEBUG: Could not parse Gemini response even after fixes")
                raise HTTPException(
                    status_code=500, 
                    detail="Failed to parse AI response. The PDF might be too large or complex. Try a shorter statement."
                )
        
        transactions_list = data.get("transactions", [])
        print(f"DEBUG: Found {len(transactions_list)} transactions in AI response")
        
        transactions_added = 0
        for tx in transactions_list:
            try:
                # Robust Date Parsing
                date_str = tx.get('date', '')
                try:
                    t_date = date.fromisoformat(date_str)
                except ValueError:
                    # Try other formats if ISO fails
                    # e.g. DD/MM/YYYY
                    if '/' in date_str:
                        parts = date_str.split('/')
                        if len(parts) == 3:
                            t_date = date(int(parts[2]), int(parts[1]), int(parts[0]))
                    else:
                        # Fallback to today if parsing fails completely, or skip?
                        # Let's log and skip to avoid bad data
                        print(f"DEBUG: Could not parse date: {date_str}")
                        continue

                # Robust Amount Parsing
                raw_amount = tx.get('amount', 0)
                if isinstance(raw_amount, str):
                    # Clean string if needed (though prompt asks for number)
                    raw_amount = float(raw_amount.replace('$', '').replace(',', ''))
                
                t_amount = abs(float(raw_amount))
                t_type = tx.get('type', 'expense').lower()
                t_desc = tx.get('description', 'Unknown Transaction')
                t_category = tx.get('category', 'Other')  # Get AI-generated category
                
                # Enforce sign based on type
                if t_type == 'expense' or t_type == 'withdrawal':
                    t_amount = -t_amount
                    t_type = 'expense'
                else:
                    t_type = 'income'
                
                transaction = models.Transaction(
                    date=t_date,
                    description=t_desc,
                    amount=t_amount,
                    category=t_category,  # Use AI-generated category
                    type=t_type,
                    bank_statement_id=db_statement.id
                )
                db.add(transaction)
                transactions_added += 1
            except (ValueError, KeyError) as e:
                print(f"DEBUG: Error parsing transaction from JSON: {tx} - {e}")
                continue

        db.commit()
        print(f"DEBUG: Total transactions added: {transactions_added}")
        return db_statement

    except Exception as e:
        print(f"DEBUG: OpenAI API Error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to parse statement with OpenAI: {str(e)}")

# --- Statement Management Endpoints ---

@router.get("/statements", response_model=List[BankStatementResponse])
def get_statements(db: Session = Depends(database.get_db)):
    """Get all uploaded bank statements"""
    return db.query(models.BankStatement).order_by(models.BankStatement.upload_date.desc()).all()

@router.delete("/statements/{statement_id}")
def delete_statement(statement_id: int, db: Session = Depends(database.get_db)):
    """Delete a bank statement and all its associated transactions"""
    statement = db.query(models.BankStatement).filter(models.BankStatement.id == statement_id).first()
    if not statement:
        raise HTTPException(status_code=404, detail="Statement not found")
    
    # Delete all transactions associated with this statement
    db.query(models.Transaction).filter(models.Transaction.bank_statement_id == statement_id).delete()
    
    # Delete the statement
    db.delete(statement)
    db.commit()
    
    return {"ok": True, "message": f"Statement '{statement.filename}' and its transactions deleted successfully"}

@router.get("/summary")
def get_monthly_summary(db: Session = Depends(database.get_db)):
    # Get total recurring income
    total_recurring_income = db.query(func.sum(models.RecurringIncome.amount)).scalar() or 0.0

    # Get total monthly loan payments
    total_loan_payments = db.query(func.sum(models.Loan.monthly_payment)).scalar() or 0.0
    
    # Aggregate expenses by month from transactions
    transactions = db.query(models.Transaction).filter(models.Transaction.amount < 0).all()
    
    summary = {}  # Key: "YYYY-MM", Value: {"income": recurring_income, "expense": total_expenses}
    
    for tx in transactions:
        month_key = tx.date.strftime("%Y-%m")
        if month_key not in summary:
            summary[month_key] = {
                "name": tx.date.strftime("%b %Y"), 
                "income": total_recurring_income,  # Use recurring income for all months
                "expense": total_loan_payments,    # Start with loan payments as base expense
                "sort_key": month_key
            }
        
        # Add transaction expense (negative amounts)
        summary[month_key]["expense"] += abs(tx.amount)
    
    # Convert to list and sort
    result = list(summary.values())
    result.sort(key=lambda x: x["sort_key"])
    
    # Return last 6 months
    return result[-6:]

class BalanceUpdate(BaseModel):
    balance: float

@router.post("/accounts/{account_id}/balance")
def update_balance(account_id: int, update: BalanceUpdate, db: Session = Depends(database.get_db)):
    account = db.query(models.BankAccount).filter(models.BankAccount.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    account.current_balance = update.balance
    account.last_updated = datetime.utcnow()
    
    # Record history
    history = models.BalanceHistory(
        account_id=account_id,
        balance=update.balance,
        timestamp=datetime.utcnow()
    )
    db.add(history)
    db.commit()
    
    return {"message": "Balance updated", "current_balance": account.current_balance}

@router.get("/accounts/{account_id}/history")
def get_balance_history(account_id: int, db: Session = Depends(database.get_db)):
    history = db.query(models.BalanceHistory)\
        .filter(models.BalanceHistory.account_id == account_id)\
        .order_by(models.BalanceHistory.timestamp.asc())\
        .all()
    return history

@router.get("/history/total")
def get_total_balance_history(db: Session = Depends(database.get_db)):
    # Fetch all history records sorted by time
    history = db.query(models.BalanceHistory).order_by(models.BalanceHistory.timestamp.asc()).all()
    
    if not history:
        return []

    # Calculate total balance over time
    total_history = []
    current_balances = {} # account_id -> balance
    
    for record in history:
        current_balances[record.account_id] = record.balance
        total_balance = sum(current_balances.values())
        total_history.append({
            "date": record.timestamp,
            "balance": total_balance
        })
        
    # Optimization: Filter to keep only the last entry for each day? 
    # For now, return all points to show granular updates.
    return total_history

# --- Recurring Income Endpoints ---

class RecurringIncomeCreate(BaseModel):
    category: str  # "Self", "Partner", "Investment Rent", "Other"
    amount: float
    custom_name: Optional[str] = None

class RecurringIncomeResponse(RecurringIncomeCreate):
    id: int
    last_updated: datetime
    class Config:
        orm_mode = True

@router.get("/recurring-income", response_model=List[RecurringIncomeResponse])
def get_recurring_income(db: Session = Depends(database.get_db)):
    """Get all recurring income sources"""
    return db.query(models.RecurringIncome).all()

@router.post("/recurring-income", response_model=RecurringIncomeResponse)
def create_or_update_recurring_income(income: RecurringIncomeCreate, db: Session = Depends(database.get_db)):
    """Create or update a recurring income source"""
    # Check if this category already exists
    existing = db.query(models.RecurringIncome).filter(
        models.RecurringIncome.category == income.category
    ).first()
    
    if existing:
        # Update existing
        existing.amount = income.amount
        existing.custom_name = income.custom_name
        existing.last_updated = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return existing
    else:
        # Create new
        db_income = models.RecurringIncome(**income.dict())
        db.add(db_income)
        db.commit()
        db.refresh(db_income)
        return db_income

@router.delete("/recurring-income/{income_id}")
def delete_recurring_income(income_id: int, db: Session = Depends(database.get_db)):
    """Delete a recurring income source"""
    income = db.query(models.RecurringIncome).filter(models.RecurringIncome.id == income_id).first()
    if not income:
        raise HTTPException(status_code=404, detail="Recurring income not found")
    db.delete(income)
    db.commit()
    return {"ok": True}
