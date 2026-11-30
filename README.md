# AI CRM Dashboard

A full-stack CRM dashboard for managing sales leads, contacts, tasks, notes, and pipeline activity. Optional Gemini integration provides AI-assisted lead summaries, email drafts, and sales insights.

## Features

- Dashboard with CRM analytics
- Lead and pipeline management
- Contact, task, and note management
- Authentication with JSON Web Tokens
- Optional Gemini-powered CRM assistance

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express, MongoDB, Mongoose
- **AI:** Google Gemini API (optional)

## Requirements

- Node.js and npm
- A MongoDB instance, local or hosted
- A Gemini API key for AI features

## Getting started

### 1. Configure the backend

Create `backend/.env` with your own values:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/ttp_crm
JWT_SECRET=replace_with_a_long_random_secret
PORT=8000
CLIENT_URL=http://localhost:5173

# Optional: required for Gemini-powered features
GEMINI_API_KEY=
# GEMINI_MODEL=
```

Never commit `.env` files, API keys, or service-account credentials.

Install dependencies and start the API:

```powershell
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:8000`. Check `http://localhost:8000/api/health` to verify it is available.

### 2. Start the frontend

In a separate terminal:

```powershell
cd frontend/AICRMDashboard
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`). The frontend uses `http://localhost:8000/api` by default. To point it elsewhere, create `frontend/AICRMDashboard/.env.local` and set:

```env
VITE_API_URL=http://localhost:8000/api
```

## Useful commands

Run these from `frontend/AICRMDashboard`:

```powershell
npm run lint
npm run build
```
