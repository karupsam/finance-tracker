from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import models, database
from pydantic import BaseModel
import yfinance as yf
import requests

router = APIRouter(
    prefix="/stacks",
    tags=["stacks"],
)

class InvestmentCreate(BaseModel):
    symbol: str
    quantity: float
    purchase_price: float
    current_price: Optional[float] = None
    currency: Optional[str] = "AUD"

class InvestmentResponse(InvestmentCreate):
    id: int
    class Config:
        orm_mode = True

class SymbolSearchResult(BaseModel):
    symbol: str
    shortname: str
    longname: Optional[str]
    exchange: str
    type: str

@router.get("/rates")
def get_exchange_rates():
    """
    Get current exchange rates (USD to AUD).
    """
    try:
        # Fetch USD to AUD exchange rate
        # USDAUD=X -> 1 USD = ? AUD
        ticker = yf.Ticker("USDAUD=X")
        hist = ticker.history(period="1d")
        if not hist.empty:
            rate = hist['Close'].iloc[-1]
            return {"USDAUD": rate}
        return {"USDAUD": 1.5}  # Fallback
    except Exception as e:
        print(f"Error fetching rates: {e}")
        return {"USDAUD": 1.5}  # Fallback

@router.get("/search", response_model=List[SymbolSearchResult])
def search_symbols(q: str = Query(..., min_length=1)):
    """
    Search for symbols using Yahoo Finance auto-complete API.
    """
    url = "https://query2.finance.yahoo.com/v1/finance/search"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    params = {
        'q': q,
        'quotesCount': 10,
        'newsCount': 0,
        'enableFuzzyQuery': False,
        'quotesQueryId': 'tss_match_phrase_query'
    }
    
    try:
        response = requests.get(url, headers=headers, params=params, timeout=5)
        data = response.json()
        
        results = []
        if 'quotes' in data:
            for quote in data['quotes']:
                # Filter for Equity and ETF
                if quote.get('quoteType') in ['EQUITY', 'ETF', 'MUTUALFUND']:
                    results.append(SymbolSearchResult(
                        symbol=quote.get('symbol'),
                        shortname=quote.get('shortname', ''),
                        longname=quote.get('longname', ''),
                        exchange=quote.get('exchange', ''),
                        type=quote.get('quoteType', '')
                    ))
        return results
    except Exception as e:
        print(f"Error searching symbols: {e}")
        return []

@router.post("/refresh")
def refresh_prices(db: Session = Depends(database.get_db)):
    """
    Update current prices for all investments using yfinance.
    """
    investments = db.query(models.Investment).all()
    if not investments:
        return {"message": "No investments to update"}
    
    symbols = [inv.symbol for inv in investments]
    # yfinance allows batch downloading
    # However, for simplicity and robustness with mixed exchanges, we might do individual or small batches
    # Let's try batch first as it's faster
    
    try:
        # Fetch data
        tickers = yf.Tickers(" ".join(symbols))
        
        updated_count = 0
        for inv in investments:
            try:
                # Access the ticker object for this symbol
                ticker = tickers.tickers[inv.symbol]
                # Fast info is often faster and more reliable for current price than history
                # But sometimes fast_info is missing. Fallback to history.
                price = None
                
                # Try fast_info (requires yfinance >= 0.2.0)
                if hasattr(ticker, 'fast_info'):
                    price = ticker.fast_info.last_price
                
                # Fallback to history if fast_info failed or returned None
                if price is None:
                    hist = ticker.history(period="1d")
                    if not hist.empty:
                        price = hist['Close'].iloc[-1]
                
                if price:
                    inv.current_price = price
                    updated_count += 1
            except Exception as e:
                print(f"Failed to update {inv.symbol}: {e}")
                continue
        
        db.commit()
        return {"message": f"Updated {updated_count} investments"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to refresh prices: {str(e)}")

@router.post("/", response_model=InvestmentResponse)
def create_investment(investment: InvestmentCreate, db: Session = Depends(database.get_db)):
    # Auto-fetch price if not provided
    if investment.current_price is None or investment.current_price == 0:
        try:
            ticker = yf.Ticker(investment.symbol)
            hist = ticker.history(period="1d")
            if not hist.empty:
                investment.current_price = hist['Close'].iloc[-1]
            else:
                investment.current_price = investment.purchase_price # Fallback
        except Exception:
            investment.current_price = investment.purchase_price # Fallback

    db_investment = models.Investment(**investment.dict())
    db.add(db_investment)
    db.commit()
    db.refresh(db_investment)
    return db_investment

@router.get("/", response_model=List[InvestmentResponse])
def read_investments(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db)):
    investments = db.query(models.Investment).offset(skip).limit(limit).all()
    return investments

@router.put("/{investment_id}", response_model=InvestmentResponse)
def update_investment(investment_id: int, investment: InvestmentCreate, db: Session = Depends(database.get_db)):
    db_investment = db.query(models.Investment).filter(models.Investment.id == investment_id).first()
    if db_investment is None:
        raise HTTPException(status_code=404, detail="Investment not found")
    
    for key, value in investment.dict().items():
        setattr(db_investment, key, value)
    
    db.commit()
    db.refresh(db_investment)
    return db_investment

@router.delete("/{investment_id}")
def delete_investment(investment_id: int, db: Session = Depends(database.get_db)):
    db_investment = db.query(models.Investment).filter(models.Investment.id == investment_id).first()
    if db_investment is None:
        raise HTTPException(status_code=404, detail="Investment not found")
    db.delete(db_investment)
    db.commit()
    return {"ok": True}
