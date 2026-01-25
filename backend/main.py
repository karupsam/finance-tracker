from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import cashflow, loans, stacks, dashboard, chat

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Personal Finance Tracker")

# CORS setup
origins = [
    "http://localhost:5173", # Vite default port
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cashflow.router)
app.include_router(loans.router)
app.include_router(stacks.router)
app.include_router(dashboard.router)
app.include_router(chat.router)

@app.get("/")
def read_root():
    return {"message": "Finance Tracker API is running"}
