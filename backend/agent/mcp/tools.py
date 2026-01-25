from .client import mcp_client

# -- Tool Logic Wrappers --
# These functions match the signature expected by Gemini tools
async def get_dashboard_summary():
    return await mcp_client.get_dashboard_summary()

async def list_transactions(account_id: int = None, limit: int = 50, start_date: str = None, end_date: str = None, search: str = None):
    return await mcp_client.list_transactions(account_id, limit, start_date, end_date, search)

async def get_monthly_summary():
    return await mcp_client.get_monthly_summary()

async def list_investments():
    return await mcp_client.list_investments()

async def list_loans():
    return await mcp_client.list_loans()

async def list_accounts():
    return await mcp_client.list_accounts()


# -- Tool Schemas --

DASHBOARD_TOOLS = [
    {
        "name": "get_dashboard_summary",
        "description": "Get high-level dashboard stats: Net Worth, Total Income, Total Expenses, Recent Activity.",
        "parameters": {"type": "OBJECT", "properties": {}, "required": []}
    }
]

TRANSACTION_TOOLS = [
    {
        "name": "list_transactions",
        "description": "Search and list bank transactions.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "limit": {"type": "INTEGER", "description": "Limit results (default 50)"},
                "search": {"type": "STRING", "description": "Search query for description or category"},
                "start_date": {"type": "STRING", "description": "YYYY-MM-DD"},
                "end_date": {"type": "STRING", "description": "YYYY-MM-DD"},
                "account_id": {"type": "INTEGER", "description": "Filter by specific account ID"}
            },
            "required": []
        }
    },
    {
        "name": "list_accounts",
        "description": "List all bank accounts to find their IDs and names.",
        "parameters": {"type": "OBJECT", "properties": {}, "required": []}
    }
]

CASHFLOW_TOOLS = [
     {
        "name": "get_monthly_summary",
        "description": "Get monthly income vs expenses summary for the last 6 months.",
        "parameters": {"type": "OBJECT", "properties": {}, "required": []}
    }
]

STACK_TOOLS = [
    {
        "name": "list_investments",
        "description": "Get current stock portfolio and values.",
        "parameters": {"type": "OBJECT", "properties": {}, "required": []}
    }
]

LOAN_TOOLS = [
    {
        "name": "list_loans",
        "description": "Get list of all active loans, including their names, current balances, interest rates, and monthly payment amounts.",
        "parameters": {"type": "OBJECT", "properties": {}, "required": []}
    }
]

# -- Mappings for Execution --
TOOL_FUNCTIONS = {
    "get_dashboard_summary": get_dashboard_summary,
    "list_transactions": list_transactions,
    "get_monthly_summary": get_monthly_summary,
    "list_investments": list_investments,
    "list_loans": list_loans,
    "list_accounts": list_accounts
}
