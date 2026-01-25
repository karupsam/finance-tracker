import httpx
import os
import json
from datetime import datetime

BASE_URL = "http://localhost:8000"

async def get_dashboard_summary():
    """Fetches the financial dashboard summary including net worth, income, etc."""
    async with httpx.AsyncClient() as client:
        resp = await client.get(f"{BASE_URL}/dashboard/")
        resp.raise_for_status()
        return resp.json()

async def list_transactions(
    account_id: int = None, 
    limit: int = 50, # Increased default limit for analysis
    start_date: str = None,
    end_date: str = None,
    search: str = None
):
    """
    Lists transactions. 
    Use this to find spending on specific categories (e.g. 'groceries') or within date ranges.
    Dates must be in 'YYYY-MM-DD' format.
    """
    params = {"limit": limit}
    if account_id: params["account_id"] = account_id
    if start_date: params["start_date"] = start_date
    if end_date: params["end_date"] = end_date
    if search: params["search"] = search
    
    async with httpx.AsyncClient() as client:
        resp = await client.get(f"{BASE_URL}/cashflow/transactions", params=params)
        resp.raise_for_status()
        return resp.json()

async def get_monthly_cashflow_summary():
    """Gets the monthly cashflow summary (income vs expense)."""
    async with httpx.AsyncClient() as client:
        resp = await client.get(f"{BASE_URL}/cashflow/summary")
        resp.raise_for_status()
        return resp.json()

async def list_investments():
    """Lists all investment positions/stocks."""
    async with httpx.AsyncClient() as client:
        resp = await client.get(f"{BASE_URL}/stacks/")
        resp.raise_for_status()
        return resp.json()

# Tool Definitions for the Agent
# We describe them in a format compatible with Gemini Function Calling
tools_schema = [
    {
        "name": "get_dashboard_summary",
        "description": "Get the high-level financial dashboard summary including net worth, total cash, total debt, and recent activity.",
        "parameters": {
            "type": "OBJECT",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "list_transactions",
        "description": "List bank transactions. Use this to analyze spending habits, find specific expenses (by description or category), or calculate totals for a period.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "limit": {"type": "INTEGER", "description": "Number of transactions to fetch (default 50)"},
                "account_id": {"type": "INTEGER", "description": "Optional Account ID to filter by"},
                "start_date": {"type": "STRING", "description": "Filter transactions after this date (YYYY-MM-DD)"},
                "end_date": {"type": "STRING", "description": "Filter transactions before this date (YYYY-MM-DD)"},
                "search": {"type": "STRING", "description": "Search term for description or category (e.g., 'Groceries', 'Woolworths')"}
            },
            "required": []
        }
    },
    {
        "name": "get_monthly_cashflow_summary",
        "description": "Get monthly breakdown of income vs expenses for the last 6 months.",
        "parameters": {
            "type": "OBJECT",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "list_investments",
        "description": "Get the current investment portfolio, including stocks, quantities, and current values.",
        "parameters": {
            "type": "OBJECT",
            "properties": {},
            "required": []
        }
    }
]

# Map names to functions for execution
available_tools = {
    "get_dashboard_summary": get_dashboard_summary,
    "list_transactions": list_transactions,
    "get_monthly_cashflow_summary": get_monthly_cashflow_summary,
    "list_investments": list_investments
}
