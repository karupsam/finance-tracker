from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import models, database
from pydantic import BaseModel
from datetime import date

router = APIRouter(
    prefix="/income",
    tags=["income"],
)

class IncomeCreate(BaseModel):
    date: date
    amount: float
    source: models.IncomeSource
    description: Optional[str] = None

class IncomeResponse(IncomeCreate):
    id: int
    class Config:
        orm_mode = True

@router.post("/", response_model=IncomeResponse)
def create_income(income: IncomeCreate, db: Session = Depends(database.get_db)):
    db_income = models.Income(**income.dict())
    db.add(db_income)
    db.commit()
    db.refresh(db_income)
    return db_income

@router.get("/", response_model=List[IncomeResponse])
def read_incomes(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db)):
    incomes = db.query(models.Income).offset(skip).limit(limit).all()
    return incomes

@router.delete("/{income_id}")
def delete_income(income_id: int, db: Session = Depends(database.get_db)):
    db_income = db.query(models.Income).filter(models.Income.id == income_id).first()
    if db_income is None:
        raise HTTPException(status_code=404, detail="Income not found")
    db.delete(db_income)
    db.commit()
    return {"ok": True}
