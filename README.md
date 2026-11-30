# Real-Time AI Human Assistant (Anam AI / LiveAvatar + Groq)

A real-time AI human assistant web application built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + Groq API** on the backend, supporting both **Anam AI** (`@anam-ai/js-sdk`, 30 free min/month with no credit card & multiple realistic stock avatars) and **HeyGen LiveAvatar** (`@heygen/liveavatar-web-sdk`).

## Required Credentials & Where to Get Them
1. **Groq API Key (`GROQ_API_KEY`)** — Free developer tier at [console.groq.com/keys](https://console.groq.com/keys).
2. **Anam AI API Key (`ANAM_API_KEY`)** — **30 free minutes/month, no credit card required**, with multiple stock realistic avatars at [lab.anam.ai](https://lab.anam.ai).
3. *(Optional)* **HeyGen LiveAvatar API Key (`HEYGEN_API_KEY`)** — Available at [app.liveavatar.com/developers](https://app.liveavatar.com/developers).

## Running Locally in VS Code (Windows)
1. Start the backend:
   ```powershell
   cd backend
   npm install
   npm run dev
   ```
2. Start the frontend:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173`, click **API Keys & Avatars**, select **Anam AI (30 Free Min/Mo)**, paste your `ANAM_API_KEY` from `lab.anam.ai` (plus `GROQ_API_KEY` if not already saved), and click **Save & Connect**.
