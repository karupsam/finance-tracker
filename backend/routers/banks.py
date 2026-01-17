from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
import models, database
from pydantic import BaseModel
from datetime import date
import pdfplumber
import io
import re

router = APIRouter(
    prefix="/banks",
    tags=["banks"],
)

class TransactionResponse(BaseModel):
    id: int
    date: date
    description: str
    amount: float
    category: Optional[str]
    class Config:
        orm_mode = True

class BankStatementResponse(BaseModel):
    id: int
    filename: str
    upload_date: date
    transactions: List[TransactionResponse] = []
    class Config:
        orm_mode = True

@router.post("/upload", response_model=BankStatementResponse)
async def upload_bank_statement(file: UploadFile = File(...), db: Session = Depends(database.get_db)):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    content = await file.read()
    
    # Create BankStatement record
    db_statement = models.BankStatement(
        filename=file.filename,
        upload_date=date.today()
    )
    db.add(db_statement)
    db.commit()
    db.refresh(db_statement)

    # Parse PDF
    transactions = []
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if not text:
                continue
            
            lines = text.split('\n')
            for line in lines:
                # Try multiple regex patterns
                # Pattern 1: DD/MM/YYYY Description Amount (e.g., 01/01/2023 Payment -1,200.00)
                # Pattern 2: YYYY-MM-DD Description Amount
                # Pattern 3: DD-Mon-YYYY Description Amount
                
                patterns = [
                    r'(\d{2}/\d{2}/\d{4})\s+(.+?)\s+(-?[\d,]+\.\d{2})',
                    r'(\d{4}-\d{2}-\d{2})\s+(.+?)\s+(-?[\d,]+\.\d{2})',
                    r'(\d{2}-[A-Za-z]{3}-\d{4})\s+(.+?)\s+(-?[\d,]+\.\d{2})'
                ]
                
                matched = False
                for pattern in patterns:
                    match = re.search(pattern, line)
                    if match:
                        t_date_str, t_desc, t_amount_str = match.groups()
                        try:
                            # Normalize amount (remove commas)
                            t_amount = float(t_amount_str.replace(',', ''))
                            
                            # Parse date
                            t_date = None
                            if '/' in t_date_str:
                                day, month, year = map(int, t_date_str.split('/'))
                                t_date = date(year, month, day)
                            elif '-' in t_date_str:
                                if len(t_date_str.split('-')[0]) == 4: # YYYY-MM-DD
                                    year, month, day = map(int, t_date_str.split('-'))
                                    t_date = date(year, month, day)
                                else: # DD-Mon-YYYY
                                    # This requires more complex parsing for "Mon", skipping for now or use datetime.strptime
                                    # For simplicity, let's stick to numeric formats or add strptime if needed
                                    pass
                            
                            if t_date:
                                transaction = models.Transaction(
                                    date=t_date,
                                    description=t_desc.strip(),
                                    amount=t_amount,
                                    bank_statement_id=db_statement.id
                                )
                                db.add(transaction)
                                transactions.append(transaction)
                                matched = True
                                break
                        except ValueError:
                            continue
                
                if not matched:
                    print(f"Unparsed line: {line}")
    
    db.commit()
    db.refresh(db_statement)
    return db_statement

@router.get("/", response_model=List[BankStatementResponse])
def read_statements(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db)):
    statements = db.query(models.BankStatement).offset(skip).limit(limit).all()
    return statements

@router.get("/transactions", response_model=List[TransactionResponse])
def read_transactions(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db)):
    transactions = db.query(models.Transaction).offset(skip).limit(limit).all()
    return transactions
