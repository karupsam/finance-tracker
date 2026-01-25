from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import models, database
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func
from typing import List, Optional
from datetime import date, datetime, timedelta

router = APIRouter(
    prefix="/dashboard",
    tags=["dashboard"],
)

class TransactionSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    date: date
    description: str
    amount: float
    category: Optional[str] = None
    type: Optional[str] = None

class ExpenseByCategory(BaseModel):
    category: str
    total: float

class DashboardSummary(BaseModel):
    total_income: float
    total_debt: float
    total_investments: float
    total_investment_returns: float
    total_cash: float
    total_monthly_income: float
    net_worth: float
    recent_transactions: List[TransactionSummary]
    top_expenses: List[TransactionSummary]
    expenses_by_category: List[ExpenseByCategory]

@router.get("/", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(database.get_db)):
    # Calculate Total Income (from Income table + positive Transactions)
    manual_income = db.query(func.sum(models.Income.amount)).scalar() or 0.0
    bank_income = db.query(func.sum(models.Transaction.amount)).filter(models.Transaction.amount > 0).scalar() or 0.0
    total_income = manual_income + bank_income

    # Calculate Total Debt (Loans)
    total_debt = db.query(func.sum(models.Loan.current_balance)).scalar() or 0.0

    # Calculate Total Cash (Bank Accounts)
    total_cash = db.query(func.sum(models.BankAccount.current_balance)).scalar() or 0.0

    # Calculate Total Investments (Stacks) & Returns
    investments = db.query(models.Investment).all()
    total_investments = 0.0
    total_investment_returns = 0.0
    
    # Fetch Exchange Rate (USD -> AUD)
    usd_aud_rate = 1.5 # Default fallback
    try:
        import yfinance as yf
        ticker = yf.Ticker("USDAUD=X")
        hist = ticker.history(period="1d")
        if not hist.empty:
            usd_aud_rate = hist['Close'].iloc[-1]
    except Exception as e:
        print(f"Error fetching rate for dashboard: {e}")

    for inv in investments:
        current_val = inv.quantity * (inv.current_price or inv.purchase_price)
        cost_basis = inv.quantity * inv.purchase_price
        
        # Convert to AUD if currency is USD
        if inv.currency == "USD":
            current_val *= usd_aud_rate
            cost_basis *= usd_aud_rate
            
        total_investments += current_val
        total_investment_returns += (current_val - cost_basis)

    # Calculate Total Monthly Income (from RecurringIncome)
    total_monthly_income = db.query(func.sum(models.RecurringIncome.amount)).scalar() or 0.0

    # Net Worth = Cash + Investments - Debt
    net_worth = total_cash + total_investments - total_debt

    # Recent Transactions (Last 5)
    recent_transactions = db.query(models.Transaction).order_by(models.Transaction.date.desc()).limit(5).all()

    # Top 10 Expenses (Largest negative amounts)
    top_expenses = db.query(models.Transaction)\
        .filter(models.Transaction.amount < 0)\
        .order_by(models.Transaction.amount.asc())\
        .limit(10)\
        .all()

    # Expenses by Category (sum of all negative transactions grouped by category, LAST 6 MONTHS)
    six_months_ago = datetime.utcnow().date() - timedelta(days=180)

    expenses_by_cat = db.query(
        func.coalesce(models.Transaction.category, 'Uncategorized').label('category'),
        func.sum(func.abs(models.Transaction.amount)).label('total')
    ).filter(
        models.Transaction.amount < 0,
        models.Transaction.date >= six_months_ago
    )\
     .group_by(models.Transaction.category)\
     .all()
    
    expenses_by_category = [
        ExpenseByCategory(category=cat, total=total)
        for cat, total in expenses_by_cat
    ]

    return DashboardSummary(
        total_income=total_income,
        total_debt=total_debt,
        total_investments=total_investments,
        total_investment_returns=total_investment_returns,
        total_cash=total_cash,
        total_monthly_income=total_monthly_income,
        net_worth=net_worth,
        recent_transactions=recent_transactions,
        top_expenses=top_expenses,
        expenses_by_category=expenses_by_category
    )
