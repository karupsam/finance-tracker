import httpx
import os
from typing import Optional

BASE_URL = "http://localhost:8000"

class FinanceMCPClient:
    """
    Acts as the MCP Client to the Finance Backend API.
    Provides methods for Agents to fetch data.
    """
    
    async def get(self, endpoint: str, params: dict = None):
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{BASE_URL}{endpoint}", params=params)
            resp.raise_for_status()
            return resp.json()

    async def get_dashboard_summary(self):
        return await self.get("/dashboard/")

    async def list_transactions(
        self, 
        account_id: Optional[int] = None, 
        limit: int = 50, 
        start_date: Optional[str] = None, 
        end_date: Optional[str] = None, 
        search: Optional[str] = None
    ):
        params = {"limit": limit}
        if account_id: params["account_id"] = account_id
        if start_date: params["start_date"] = start_date
        if end_date: params["end_date"] = end_date
        if search: params["search"] = search
        return await self.get("/cashflow/transactions", params)

    async def get_monthly_summary(self):
        return await self.get("/cashflow/summary")

    async def list_investments(self):
        return await self.get("/stacks/")

    async def list_loans(self):
        return await self.get("/loans/")

    async def list_accounts(self):
        return await self.get("/cashflow/accounts")

# Singleton instance
mcp_client = FinanceMCPClient()
