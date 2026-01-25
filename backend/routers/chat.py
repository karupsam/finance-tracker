from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from agent.orchestrator import Orchestrator

router = APIRouter(
    prefix="/chat",
    tags=["chat"],
)

# Initialize the Orchestrator
orchestrator = Orchestrator()

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str

@router.post("/", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    """
    Endpoint to interact with the Multi-Agent Finance System.
    """
    try:
        if not request.message.strip():
            raise HTTPException(status_code=400, detail="Message cannot be empty")
            
        response_text = await orchestrator.process_user_query(request.message)
        
        # Fallback if model returns nothing (rare but possible with tool calls sometimes)
        if not response_text:
             response_text = "I processed your request but didn't generate a text response. Please check the data."
             
        return ChatResponse(response=response_text)
    except Exception as e:
        print(f"Chat Endpoint Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
