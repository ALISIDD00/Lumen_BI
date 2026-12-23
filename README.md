# Lumen BI

Lumen BI is a full-stack business intelligence and predictive analytics web application built for small and medium-sized enterprises (SMEs). Users can upload CSV sales datasets, explore interactive dashboards and KPIs, run machine learning sales forecasts, generate narrative business insights and anomaly alerts, and export reports.

- **Repository:** https://github.com/ALISIDD00/Lumen_BI.git
- **Module:** SWE6010 Portfolio Submission — Ali Siddiqui (`2533976`)

## Architecture Overview

Lumen BI uses a three-tier architecture backed by MongoDB Atlas:

1. **Frontend (React + TypeScript + TanStack Start)** — Runs on port `5173`. Provides the landing page, authentication flows, role-based workspaces (SME User and Admin), Recharts visualisations, dataset explorer, ML prediction runner, AI insights, reports, profile, and settings.
2. **Backend API (Node.js + Express)** — Runs on port `5000`. Handles JWT authentication, role-based access control, CSV dataset ingestion, analytics aggregation, billing simulation, and MongoDB Atlas persistence via Mongoose.
3. **ML Microservice (Python + Flask + scikit-learn)** — Runs on port `8000`. Exposes `/health` and `/predict`, auto-detects numeric targets and date columns, cleans missing values, trains and evaluates **Linear Regression** and **Random Forest** regressors (`R²`, `RMSE`, `MAE`), and returns forecast data.
4. **Database (MongoDB Atlas)** — Stores users, datasets, predictions, and reports with per-user data isolation (`Admin` role can view platform-wide data).

```text
Browser (React / TypeScript :5173)
        │
        ▼
Node.js / Express API (:5000) ──► MongoDB Atlas (Mongoose)
        │                     ──► Optional AI Providers (Gemini / Groq, with built-in fallback)
        ▼
Python Flask ML Microservice (:8000) ──► scikit-learn / pandas / joblib
```

## Folder Structure

```text
Lumen_BI/
├── src/                      # Frontend (TanStack Start, React, TypeScript, Tailwind)
│   ├── components/           # App shell, charts, UI primitives
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # API client, auth helpers, theme, utilities
│   ├── mock/                 # Sample display data
│   ├── routes/               # File-based routes (auth, dashboard, data, predictions, reports, admin)
│   ├── services/             # Analytics service wrappers
│   └── types/                # Shared TypeScript interfaces
├── backend/                  # Node.js / Express API server
│   ├── middleware/           # JWT auth and Admin role guards
│   ├── models/               # Mongoose schemas (User, Dataset, Prediction, Report)
│   ├── routes/               # auth, datasets, analytics, predictions, reports, billing, admin
│   ├── sample_data/          # Sample CSV sales dataset
│   ├── services/             # AI narrative service (Gemini / Groq with deterministic fallback)
│   ├── uploads/              # Runtime CSV upload folder (gitignored)
│   ├── .env.example          # Backend environment template (placeholders only)
│   └── server.js             # Express entry point
├── ml_service/
│   └── app.py                # Python Flask ML microservice (scikit-learn)
├── public/                   # Static assets (demo preview images, robots.txt)
├── sample_data/              # Root sample CSV sales dataset
├── middleware/               # Root delegation shim for backend auth middleware
├── models/                   # Root delegation shims for backend Mongoose models
├── app.py                    # Root entry point delegating to ml_service/app.py
├── server.js                 # Root TanStack Start SSR entry delegating to src/server.ts
├── .env.example              # Combined environment template (placeholders only)
└── package.json              # Frontend scripts and dependencies
```

## Key API Endpoints

Backend API (port `5000`):
- `GET  /api/health` — Backend and database health check
- `/api/auth` — Register, login, profile, and session verification
- `/api/datasets` — Upload CSV, list datasets, preview rows, delete dataset
- `/api/analytics` — KPI summary and chart series
- `/api/predictions` — Run ML forecasts via the Python microservice and view past runs
- `/api/reports` — Generate and retrieve executive reports with optional Gemini/Groq narratives
- `/api/billing` — Simulated subscription plan upgrade workflow
- `/api/admin` — Admin-only workspace overview and governance endpoints

ML microservice (port `8000`):
- `GET  /health` — Service health and AI key configuration flags
- `POST /predict` — Accepts JSON `{ filePath, targetColumn, modelType }` or multipart CSV `file`

## Environment Setup

No real secrets, API keys, or `.env` files are included in this submission. Copy the placeholder templates and supply your own values:

- **Root template:** [`.env.example`](.env.example)
- **Backend template:** [`backend/.env.example`](backend/.env.example)

> **Note for examiners / reviewers:** If you would like to test against pre-configured database or AI API keys without creating your own accounts, you can request temporary test keys separately via email or review the live demo / screenshots in `../Documentation_Artifacts/Screenshots/`.

Required variables:
- `MONGODB_URI` — MongoDB Atlas (or local MongoDB) connection string
- `JWT_SECRET` — Long random secret string for signing JWT tokens
- `VITE_API_URL` — Backend API URL for the frontend (default `http://localhost:5000`)

Optional variables:
- `PORT` (default `5000`), `FRONTEND_URL` (default `http://localhost:5173`)
- `PYTHON_ML_SERVICE_URL` (default `http://localhost:8000`), `ML_PORT` (default `8000`), `NODE_BACKEND_URL` (default `http://localhost:5000`)
- `GEMINI_API_KEY`, `GROQ_API_KEY` — Enable live LLM summaries and anomaly alerts (deterministic fallback summaries are used automatically if omitted)

## Running Locally

### Prerequisites
- Node.js 18+ and npm
- Python 3.10+ with `pip`
- MongoDB Atlas database (or local MongoDB instance)

### 1. Install dependencies

```bash
# Frontend dependencies (from Lumen_BI/)
npm install

# Backend dependencies
cd backend
npm install
cd ..

# Python ML microservice dependencies
pip install flask flask-cors numpy pandas scikit-learn joblib
```

### 2. Create `.env` files from templates

```bash
# Windows PowerShell
Copy-Item .env.example .env
Copy-Item backend\.env.example backend\.env

# macOS / Linux
cp .env.example .env
cp backend/.env.example backend/.env
```

Edit `.env` and `backend/.env` with your `MONGODB_URI` and a strong random `JWT_SECRET`.

### 3. Start all three services

Open three terminals inside `Lumen_BI/`:

```bash
# Terminal 1 — Python ML microservice (port 8000)
npm run ml

# Terminal 2 — Node.js / Express backend (port 5000)
cd backend
npm run dev

# Terminal 3 — React / TanStack Start frontend (port 5173)
npm run dev
```

Open `http://localhost:5173` in your browser once all three services are running.

## Useful Scripts

- `npm run dev` — Start the Vite/TanStack Start dev server on port `5173`
- `npm run build` — Build the frontend for production
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint
- `npm run format` — Format files with Prettier
- `npm run backend` — Start `backend/server.js`
- `npm run ml` — Start `ml_service/app.py`

## Sample Data

Sample CSV sales datasets are included at `sample_data/sme_sales_data.csv`, `backend/sample_data/sme_sales_data.csv`, and `../Documentation_Artifacts/Sample_Datasets/`.

## Security Notes

- `.env` files, API key files, `*.pem`/`*.key`, logs, build outputs (`.output/`, `dist/`, `.tanstack/`, `.wrangler/`), `.lovable/`, `__pycache__/`, runtime uploads, and `node_modules/` are excluded via `.gitignore`.
- Passwords are hashed with `bcryptjs` and user queries are isolated per account unless the caller has the `Admin` role.
