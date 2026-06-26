# Thomas AI - Production Deployment Guide

Welcome to the production version of Thomas AI! This folder is prepared for a seamless deployment to **Railway.app**.

## 🚀 Quick Start (For Beginners)

### Step 1: Push to GitHub
1.  Log in to [GitHub.com](https://github.com).
2.  Create a new **Private** repository named `thomas-rail`.
3.  Upload all files from this `thomas-rail-production` folder to your new repository.

### Step 2: Connect to Railway
1.  Log in to [Railway.app](https://railway.app) with your GitHub.
2.  Click **"+ New Project"** > **"Deploy from GitHub repo"**.
3.  Select your `thomas-rail` repository.
4.  Railway will automatically detect the settings and start the build.

### Step 3: Add Variables (The "Engine Room")
1.  In Railway, go to the **"Variables"** tab of your new service.
2.  Click **"Bulk Import"**.
3.  Paste the contents of `.env.example` (filled with your real keys) or follow the `SECRETS.md` guide.
4.  **Crucial:** Ensure `PORT` is set to `3000`.

### Step 4: Database Setup (Turso)
1.  Sign up at [Turso.tech](https://turso.tech).
2.  Create a new database named `thomasrail`.
3.  Copy the **URL** (starts with `libsql://`) and **Auth Token**.
4.  Add these to your Railway Variables as `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.
5.  **Initialization:** The app will automatically create the necessary tables on the first run.

### Step 5: Custom Domain (GoDaddy)
1.  In Railway, go to the **"Settings"** tab.
2.  Scroll down to **"Domains"** and click **"Custom Domain"**.
3.  Enter `thomasrail.co.uk`.
4.  Railway will give you a **Value** (usually a CNAME or an IP).

---

## 🛠 DNS Records (GoDaddy)

Go to your GoDaddy DNS Management and add these:

| Type | Name | Value |
| :--- | :--- | :--- |
| **CNAME** | `www` | `thomasrail.co.uk` |
| **A** | `@` | (The IP address provided by Railway) |
| **CNAME** | `app` | (The Railway project URL, e.g., `thomas-rail.up.railway.app`) |

---

## 💳 Stripe Webhook Setup
1.  Go to [Stripe Dashboard > Developers > Webhooks](https://dashboard.stripe.com/webhooks).
2.  Click **"+ Add endpoint"**.
3.  **Endpoint URL:** `https://thomasrail.co.uk/whatsapp/webhook` (or `/api/webhook` if using the standard path).
4.  **Select events:** `checkout.session.completed`, `customer.subscription.deleted`.
5.  Copy the **Signing secret** (starts with `whsec_`) and add it to Railway as `STRIPE_WEBHOOK_SECRET`.

---

## 🏗 Why this architecture?
This is deployed as a **Unified Service**. The Node.js backend acts as the "brain" and also serves the frontend "skin" to the user. This is simpler, cheaper, and faster for a single-domain app.
