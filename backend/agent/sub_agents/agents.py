from .base import BaseAgent
from ..mcp.tools import (
    DASHBOARD_TOOLS, TRANSACTION_TOOLS, CASHFLOW_TOOLS, STACK_TOOLS, LOAN_TOOLS, TOOL_FUNCTIONS
)

class TransactionAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="TransactionAgent",
            tools_schema=TRANSACTION_TOOLS,
            tool_functions=TOOL_FUNCTIONS,
            system_instruction="You are a Transaction Analyst. Your job is to find specific transactions, calculate spending totals for categories or dates, and analyze spending habits. Use 'list_transactions' with filters. If a user asks about a specific account by NAME, use 'list_accounts' first to find the ID, then filter transactions by that ID."
        )

class StackAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="StackAgent",
            tools_schema=STACK_TOOLS,
            tool_functions=TOOL_FUNCTIONS,
            system_instruction="You are an Investment Portfolio Manager. Your job is to report on stock holdings, quantity, and values. Use 'list_investments'."
        )

class CashflowAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="CashflowAgent",
            tools_schema=CASHFLOW_TOOLS,
            tool_functions=TOOL_FUNCTIONS,
            system_instruction="You are a Cashflow Analyst. Your job is to report on MONTHLY income vs expenses trends. Use 'get_monthly_summary'."
        )

class LoanAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="LoanAgent",
            tools_schema=LOAN_TOOLS,
            tool_functions=TOOL_FUNCTIONS,
            system_instruction="You are a Loan Officer. Your job is to report on active loans and debts. Use 'list_loans' to fetch ALL loan details. If the user asks about a specific loan (e.g. 'PPOR', 'Car Loan'), fetch the list first, then search for that name in the results (partial match allowed). Once found, answer with that SPECIFIC loan's details (Balance, Monthly Payment). Do not just say 'I can list them', actually do the work."
        )

class DashboardAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="DashboardAgent",
            tools_schema=DASHBOARD_TOOLS,
            tool_functions=TOOL_FUNCTIONS,
            system_instruction="You are a Financial Overview Assistant. Your job is to provide high-level summaries like Net Worth, Total Assets, Total Debt. Use 'get_dashboard_summary'."
        )
