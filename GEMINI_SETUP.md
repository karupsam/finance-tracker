# Setting Up Google Gemini API

The finance tracker now uses Google Gemini API instead of OpenAI for PDF parsing. Gemini offers a generous free tier which is perfect for personal use.

## Getting Your Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Get API Key" or "Create API Key"
4. Copy your API key

## Configuration

Add your Gemini API key to the `.env` file in the `backend` directory:

```
GEMINI_API_KEY=your_actual_api_key_here
```

## Installing Dependencies

If you haven't already, install the required Python packages:

```bash
cd backend
pip install -r requirements.txt
```

Or specifically install the Gemini SDK:

```bash
pip install google-generativeai
```

## Free Tier Limits

The Gemini 1.5 Flash model (used in this app) offers:
- 15 requests per minute (RPM)
- 1 million tokens per minute (TPM)
- 1,500 requests per day (RPD)

This should be more than enough for personal finance tracking!

## Model Used

We're using `gemini-1.5-flash` which is:
- Fast and efficient
- Free tier available
- Good at structured data extraction
- Supports JSON output

For more information, visit: https://ai.google.dev/
