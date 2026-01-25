import os
from google import genai
from google.genai import types
from datetime import datetime

class BaseAgent:
    def __init__(self, name: str, tools_schema: list, tool_functions: dict, system_instruction: str):
        self.name = name
        self.tools_schema = tools_schema
        self.tool_functions = tool_functions
        self.system_instruction = system_instruction
        
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.client = genai.Client(api_key=self.api_key)
        self.model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

    async def process(self, query: str):
        """
        Processes a query using the specialized agent.
        """
        # Filter functions to only those allowed for this agent
        allowed_names = [t['name'] for t in self.tools_schema]
        funcs = [self.tool_functions[name] for name in allowed_names if name in self.tool_functions]
        
        today = datetime.now().strftime("%Y-%m-%d")
        full_instruction = f"Role: {self.name}\nContext: Today is {today}.\n{self.system_instruction}"
        
        try:
            response = await self.client.aio.models.generate_content(
                model=self.model_name,
                contents=query,
                config=types.GenerateContentConfig(
                    system_instruction=full_instruction,
                    tools=funcs,
                    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=False)
                )
            )
            return response.text
        except Exception as e:
            return f"[{self.name}] Failed to process request: {str(e)}"
