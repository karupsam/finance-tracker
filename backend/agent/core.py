import os
from google import genai
from google.genai import types
from .tools import available_tools
from dotenv import load_dotenv

load_dotenv()

class FinanceAgent:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        if not self.api_key:
            print("WARNING: GEMINI_API_KEY not found.")
            
        self.client = genai.Client(api_key=self.api_key)
        self.model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
        
        # System instruction
        self.system_instruction = """
        You are an advanced AI Finance Assistant and Orchestrator for a personal finance tracker application.
        Your goal is to help the user understand their financial health by querying the available data.
        
        You have access to valid tools that can fetch real data from the user's system:
        - get_dashboard_summary: Net worth, total cash, debt, recurring income.
        - list_transactions: Recent bank transactions.
        - get_monthly_cashflow_summary: Monthly income vs expenses history.
        - list_investments: Current stock portfolio.
        
        STRATEGY:
        1. Analyze the user's request.
        2. Call the appropriate tool(s) to get the data.
        3. Interpret the data and answer the user's question clearly.
        4. If you can't find the answer in the data, say so politely.
        
        Format numbers as currency (e.g. $1,234.56). Use lists or bullet points for readability.
        """

    async def process_message(self, message: str):
        """
        Process a user message using the Gemini Agent with tools.
        """
        tool_functions = list(available_tools.values())
        
        try:
            # We use the async version of the client (aio)
            response = await self.client.aio.models.generate_content(
                model=self.model_name,
                contents=message,
                config=types.GenerateContentConfig(
                    system_instruction=self.system_instruction,
                    temperature=0.4,
                    tools=tool_functions,
                    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=False)
                )
            )
            
            # with automatic_function_calling enabled, the SDK handles the turn-taking 
            # and returns the final text response.
            return response.text
            
        except Exception as e:
            print(f"Agent Processing Error: {e}")
            return f"I'm sorry, I encountered an issue connecting to the financial brain. ({str(e)})"
