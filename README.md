# 💰 AI-Powered Personal Finance Tracker

A privacy-focused, self-hosted personal finance dashboard that uses AI to automatically parse bank statements, categorize transactions, and track your net worth. Built with **FastAPI** and **React**.

![Finance Tracker Dashboard](https://via.placeholder.com/800x400?text=Finance+Tracker+Dashboard+Preview)
*(Replace with an actual screenshot of your dashboard)*

## ✨ Features

*   **AI-Powered Transaction Parsing**: Upload PDF bank statements and let Google Gemini (or OpenAI) extract and categorize transactions automatically.
*   **Privacy First**: Your financial data stays on your local machine. No third-party aggregators or subscription fees.
*   **Comprehensive Dashboard**:
    *   Real-time Net Worth tracking.
    *   Monthly Cashflow analysis (Income vs. Expenses).
    *   Expense breakdown by Category (Interactive Pie Chart).
    *   Investment tracking with live market data.
*   **Transaction Management**: Search, filter, and sort transactions. Manually add cash entries.
*   **Recurring Income**: Track monthly salary and other income sources.
*   **Loan Tracking**: Monitor loan balances and include repayments in your monthly expenses.

## 🛠️ Tech Stack

*   **Frontend**: React (Vite), TailwindCSS, Recharts, Lucide Icons
*   **Backend**: Python (FastAPI), SQLAlchemy, SQLite
*   **AI/LLM**: Google Gemini API (Free tier supported) for document parsing

## 🚀 Getting Started

Follow these instructions to get the project up and running on your local machine.

### Prerequisites

*   **Node.js** (v16 or higher)
*   **Python** (v3.9 or higher)
*   **Google Gemini API Key**: [Get one for free here](https://aistudio.google.com/app/apikey)

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/finance-tracker.git
cd finance-tracker
```

### 2. Backend Setup

Navigate to the backend folder and set up the Python environment.

```bash
cd backend

# Create a virtual environment
python3 -m venv venv

# Activate the virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
# venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

**Configure Environment Variables:**

Create a `.env` file in the `backend` directory:

```bash
touch .env
```

Add your configuration to `.env`:

```env
# Google Gemini API Key (Required for PDF parsing)
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Select specific model (defaults to gemini-1.5-flash)
GEMINI_MODEL=gemini-1.5-flash

# Optional: OpenAI API Key (if you prefer OpenAI over Gemini)
# OPENAI_API_KEY=your_openai_key
```

**Run the Backend Server:**

```bash
uvicorn main:app --reload
```
The backend API will start at `http://localhost:8000`.

### 3. Frontend Setup

Open a new terminal window, navigate to the frontend folder, and install dependencies.

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The application will be available at `http://localhost:5173`.

## 📖 Usage Guide

1.  **Dashboard**: Upon opening the app, you'll see your financial overview.
2.  **Upload Statements**: Go to the **Cashflow** tab, select a bank account, and upload a PDF bank statement.
3.  **Review Data**: The AI will process the file (this takes a few seconds) and populate your transactions list.
4.  **Track Assets**: Use the **Investment** section to add your stocks or assets for net worth calculation.

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
