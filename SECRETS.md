# Thomas AI - Production Secrets Guide

This document lists the essential API keys and credentials required to run Thomas AI in production on Railway.

### 1. Google Gemini API (NLP)
*   **Key:** `GEMINI_API_KEY`
*   **Where to get it:** [Google AI Studio](https://aistudio.google.com/app/apikey)
*   **Purpose:** Powers the natural language chat interface.

### 2. National Rail Darwin Token (Live Status)
*   **Key:** `DARWIN_TOKEN`
*   **Where to get it:** [National Rail Enquiries Developer Portal](https://opendata.nationalrail.co.uk/)
*   **Purpose:** Fetches live train times and delay information.

### 3. TrainSplit B2B API (Ticketing)
*   **Key:** `TRAINSPLIT_API_KEY`
*   **Where to get it:** Contact TrainSplit for a B2B API key.
*   **Purpose:** Performs fare searches and split-ticketing optimization.

### 4. Turso Database (Data Storage)
*   **Keys:** `DATABASE_URL` and `DATABASE_AUTH_TOKEN`
*   **Where to get it:** [Turso Console](https://turso.tech/)
*   **Steps:** Create a database, then click "Generate Token".

### 5. Stripe (Payments)
*   **Keys:** `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
*   **Where to get it:** [Stripe Dashboard > Developers > API keys](https://dashboard.stripe.com/apikeys)
*   **Product:** You must also set `STRIPE_PLUS_PRICE_ID` for the subscription plan.

### 6. National Rail HSP (Historical Performance)
*   **Keys:** `HSP_USER` and `HSP_PASSWORD`
*   **Where to get it:** [National Rail HSP API](http://hsp-prod.hscic.gov.uk/hsp-api/)
*   **Purpose:** Required for automated Delay Repay claim verification.

---
**Deployment Tip:** In Railway, go to the **Variables** tab and click **Bulk Import** to paste these values in one go.
