# AI Agent Architecture

This document describes the **Multi-Agent System** architecture used in the Finance Tracker application. The system is designed to provide intelligent, domain-specific responses by orchestrating specialized agents that interact with the backend API via a Model Context Protocol (MCP) pattern.

## 🏗️ High-Level Design

The system follows a **Hub-and-Spoke** model where a central **Orchestrator** delegates tasks to specialized **Sub-Agents**. Each Sub-Agent is responsible for a specific domain of the application (Transactions, Investments, Cashflow, etc.) and has access to specific tools (API endpoints).

### 🧜‍♀️ Architecture Diagram

```mermaid
graph TD
    User[User / Chat Widget] -->|Query| API[API Endpoint /chat]
    API --> Orchestrator[🤖 Orchestrator Agent]
    
    subgraph "Agent Layer"
        Orchestrator -->|Delegates Spending Qs| TransAgent[🛒 Transaction Agent]
        Orchestrator -->|Delegates Investment Qs| StackAgent[📈 Stack Agent]
        Orchestrator -->|Delegates Trend Qs| CashflowAgent[📊 Cashflow Agent]
        Orchestrator -->|Delegates Debt Qs| LoanAgent[💳 Loan Agent]
        Orchestrator -->|Delegates Overview Qs| DashboardAgent[🏠 Dashboard Agent]
    end

    subgraph "MCP Layer (Model Context Protocol)"
        TransAgent -->|Calls Helper| MCPTools[MCP Tools / Client]
        StackAgent -->|Calls Helper| MCPTools
        CashflowAgent -->|Calls Helper| MCPTools
        LoanAgent -->|Calls Helper| MCPTools
        DashboardAgent -->|Calls Helper| MCPTools
    end

    subgraph "Backend Services"
        MCPTools -->|HTTP Request| BE_Trans[GET /transactions]
        MCPTools -->|HTTP Request| BE_Stack[GET /stacks]
        MCPTools -->|HTTP Request| BE_Cash[GET /cashflow]
        MCPTools -->|HTTP Request| BE_Loan[GET /loans]
        MCPTools -->|HTTP Request| BE_Dash[GET /dashboard]
    end

    BE_Trans --> DB[(Database)]
    BE_Stack --> DB
```

## 🧩 Components

### 1. Orchestrator Agent (`backend/agent/orchestrator.py`)
*   **Role:** The "Brain" or "Router".
*   **Responsibility:** Receives the raw user query, understands the intent, and calls the appropriate Sub-Agent(s). It synthesizes the final response from the sub-agents' reports.
*   **Tools:** `ask_transaction_agent`, `ask_stack_agent`, `ask_cashflow_agent`, etc.

### 2. Sub-Agents (`backend/agent/sub_agents/`)
Specialized agents inheriting from `BaseAgent`. Each has a unique system prompt and a restricted set of tools.

*   **Transaction Agent:** Analyzes spending habits, searches for specific charges.
    *   *Tools:* `list_transactions` (with date/search filters).
*   **Stack Agent:** Manages investment portfolio inquiries.
    *   *Tools:* `list_investments`.
*   **Cashflow Agent:** Analyzes income vs. expense trends over time.
    *   *Tools:* `get_monthly_summary`.
*   **Loan Agent:** Tracks debts and repayment status.
    *   *Tools:* `list_loans`.
*   **Dashboard Agent:** Provides high-level net worth and financial health checks.
    *   *Tools:* `get_dashboard_summary`.

### 3. MCP Layer (`backend/agent/mcp/`)
Implements the connection between the Agents (AI) and the actual Application Logic (API).

*   **`client.py`**: An `httpx` based client that acts as the "MCP Client", making actual HTTP calls to the running backend service (`localhost:8000`).
*   **`tools.py`**: Defines the JSON Schemas that the LLM (Gemini) uses to understand what tools are available.

## 🚀 Flow of a Request

1.  **User Input:** "How much did I spend on groceries last week?"
2.  **API:** The `/chat` endpoint accepts the message and passes it to the `Orchestrator`.
3.  **Orchestrator:** Analyzes the intent ("spending analysis") and calls `ask_transaction_agent("How much did I spend on groceries last week?")`.
4.  **Transaction Agent:** Receives the query. Its system prompt tells it to use the `list_transactions` tool. It extracts the date range for "last week" and the search term "groceries".
5.  **MCP Tool:** The agent executes `list_transactions(start_date="...", end_date="...", search="groceries")`.
6.  **Backend API:** The tool makes a request to `GET /cashflow/transactions?...`.
7.  **Response:** The API returns the JSON list of transactions.
8.  **Transaction Agent:** Calculates the sum from the JSON and generates a text response: "You spent $150.50 on groceries...".
9.  **Orchestrator:** Receives the text and passes it back to the user (or adds more info if needed).
