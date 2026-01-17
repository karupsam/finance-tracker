from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import models, database
from pydantic import BaseModel

router = APIRouter(
    prefix="/loans",
    tags=["loans"],
)

class LoanCreate(BaseModel):
    name: str
    total_amount: float
    current_balance: float
    monthly_payment: float
    interest_rate: float

class LoanResponse(LoanCreate):
    id: int
    class Config:
        orm_mode = True

@router.post("/", response_model=LoanResponse)
def create_loan(loan: LoanCreate, db: Session = Depends(database.get_db)):
    db_loan = models.Loan(**loan.dict())
    db.add(db_loan)
    db.commit()
    db.refresh(db_loan)
    return db_loan

@router.get("/", response_model=List[LoanResponse])
def read_loans(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db)):
    loans = db.query(models.Loan).offset(skip).limit(limit).all()
    return loans

@router.put("/{loan_id}", response_model=LoanResponse)
def update_loan(loan_id: int, loan: LoanCreate, db: Session = Depends(database.get_db)):
    db_loan = db.query(models.Loan).filter(models.Loan.id == loan_id).first()
    if db_loan is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    for key, value in loan.dict().items():
        setattr(db_loan, key, value)
    
    db.commit()
    db.refresh(db_loan)
    return db_loan

@router.delete("/{loan_id}")
def delete_loan(loan_id: int, db: Session = Depends(database.get_db)):
    db_loan = db.query(models.Loan).filter(models.Loan.id == loan_id).first()
    if db_loan is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    db.delete(db_loan)
    db.commit()
    return {"ok": True}
