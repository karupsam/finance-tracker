import os
from google import genai
from google.genai import types
from agent.sub_agents.agents import (
    TransactionAgent, StackAgent, CashflowAgent, LoanAgent, DashboardAgent
)

class Orchestrator:
    def __init__(self):
        # Initialize Sub Agents
        self.transaction_agent = TransactionAgent()
        self.stack_agent = StackAgent()
        self.cashflow_agent = CashflowAgent()
        self.loan_agent = LoanAgent()
        self.dashboard_agent = DashboardAgent()
        
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.client = genai.Client(api_key=self.api_key)
        self.model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

    # -- Delegation Tools for the Orchestrator --
    async def ask_transaction_agent(self, query: str = ""):
        """Consult the Transaction Agent for spending analysis, finding transactions, etc."""
        # Pass the original query or a refined one
        return await self.transaction_agent.process(query)

    async def ask_stack_agent(self, query: str = ""):
        """Consult the Investment Agent for stock portfolio questions."""
        return await self.stack_agent.process(query)

    async def ask_cashflow_agent(self, query: str = ""):
        """Consult the Cashflow Agent for monthly income/expense trends."""
        return await self.cashflow_agent.process(query)
    
    async def ask_loan_agent(self, query: str = ""):
        """Consult the Loan Agent for debt and loan inquiries."""
        return await self.loan_agent.process(query)

    async def ask_dashboard_agent(self, query: str = ""):
        """Consult the Dashboard Agent for Net Worth and high-level summaries."""
        return await self.dashboard_agent.process(query)

    async def process_user_query(self, user_query: str):
        """
        Main entry point. Routes the query to the appropriate sub-agent(s).
        """
        delegation_tools = [
            self.ask_transaction_agent,
            self.ask_stack_agent,
            self.ask_cashflow_agent,
            self.ask_loan_agent,
            self.ask_dashboard_agent
        ]
        
        system_instruction = """
        You are the Chief Financial Orchestrator. 
        Your responsibility is to understand the user's financial question and delegate it to the correct Specialist Agent(s).
        
        AGENTS AVAILABLE:
        - Transaction Agent: Detailed spending, expenses, finding specific charges.
        - Stack Agent: Stocks, investments, portfolio value.
        - Cashflow Agent: Monthly patterns, history of income vs expenses.
        - Loan Agent: Active loans, debt summaries.
        - Dashboard Agent: Headlines, Net Worth, Total Cash.
        
        INSTRUCTIONS:
        1. Analyze the User Query.
        2. Call the function for the most relevant agent(s). Pass the full user query to them.
        3. If the user asks a compound question (e.g. "Net worth AND spending"), call MULTIPLE agents.
        4. Receive the reports from the agents and synthesize a final, helpful answer for the user.
        
        Do not try to answer financial data questions yourself without consulting an agent.
        """
        
        try:
            response = await self.client.aio.models.generate_content(
                model=self.model_name,
                contents=user_query,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    tools=delegation_tools,
                    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=False)
                )
            )
            return response.text
        except Exception as e:
            print(f"Orchestrator Error: {e}")
            return f"System Error: {str(e)}"
