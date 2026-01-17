from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey, Enum, DateTime
from sqlalchemy.orm import relationship
import enum
from database import Base
from datetime import datetime

class IncomeSource(str, enum.Enum):
    SELF = "self"
    WIFE = "wife"
    PROPERTY = "property"

class Income(Base):
    __tablename__ = "incomes"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False)
    amount = Column(Float, nullable=False)
    source = Column(Enum(IncomeSource), nullable=False)
    description = Column(String, nullable=True)

class BankAccount(Base):
    __tablename__ = "bank_accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    type = Column(String) # Checking, Savings, Credit Card, Investment
    current_balance = Column(Float, default=0.0)
    last_updated = Column(DateTime, default=datetime.utcnow)

    statements = relationship("BankStatement", back_populates="account")
    balance_history = relationship("BalanceHistory", back_populates="account")

class BalanceHistory(Base):
    __tablename__ = "balance_history"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("bank_accounts.id"))
    balance = Column(Float)
    timestamp = Column(DateTime, default=datetime.utcnow)

    account = relationship("BankAccount", back_populates="balance_history")

class BankStatement(Base):
    __tablename__ = "bank_statements"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String)
    upload_date = Column(Date)
    account_id = Column(Integer, ForeignKey("bank_accounts.id"), nullable=True)

    account = relationship("BankAccount", back_populates="statements")
    transactions = relationship("Transaction", back_populates="statement")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False)
    description = Column(String, nullable=False)
    amount = Column(Float, nullable=False) # Positive = Income, Negative = Expense
    category = Column(String, nullable=True)
    type = Column(String, nullable=True) # "income" or "expense" - derived from amount usually, but explicit field helps
    bank_statement_id = Column(Integer, ForeignKey("bank_statements.id"), nullable=True) # Nullable for manual entries

    statement = relationship("BankStatement", back_populates="transactions")

class Loan(Base):
    __tablename__ = "loans"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    total_amount = Column(Float, nullable=False)
    current_balance = Column(Float, nullable=False)
    monthly_payment = Column(Float, nullable=False)
    interest_rate = Column(Float, nullable=False)

class Investment(Base):
    __tablename__ = "investments"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String, nullable=False, unique=True)
    quantity = Column(Float, nullable=False)
    purchase_price = Column(Float, nullable=False) # Average purchase price
    currency = Column(String, default="AUD") # "AUD" or "USD"
    current_price = Column(Float, nullable=True) # To be updated via API or manual

class RecurringIncome(Base):
    __tablename__ = "recurring_income"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String, nullable=False)  # "Self", "Partner", "Investment Rent", "Other"
    amount = Column(Float, nullable=False)
    custom_name = Column(String, nullable=True)  # For "Other" category
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
