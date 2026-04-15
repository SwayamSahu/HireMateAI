# HireMate — AI Mock Interview Platform

> "Know exactly where you stand before your next interview."

HireMate is a full-stack SaaS platform that gives job seekers role-specific AI mock interviews, structured feedback, and a benchmark percentile score.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite + TypeScript |
| Styling | Tailwind CSS v3 + shadcn/ui components |
| State | Zustand (auth/session) + TanStack Query (server state) |
| Backend | Python 3.11 + FastAPI (async throughout) |
| ORM | SQLAlchemy 2.0 async + Alembic |
| Database | PostgreSQL 16 + pgvector extension |
| AI | Anthropic Claude API — claude-sonnet-4-20250514 |
| Auth | JWT — access token (30 min, memory) + refresh (7 day, httpOnly cookie) |
| Charts | Recharts |
| Dev | Docker Compose |

## Quick Start

### 1. Clone and configure

```bash
git clone <repo>
cd hiremate

# Backend
cp backend/.env.example backend/.env
# Edit backend/.env — fill in SECRET_KEY and ANTHROPIC_API_KEY

# Frontend
cp frontend/.env.example frontend/.env
```

### 2. Start the database

```bash
docker-compose up db -d
```

### 3. Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Run migrations
alembic upgrade head

# Seed questions
python -m app.seed_questions

# Start API server
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend setup

```bash
cd frontend
npm install

# Initialize shadcn/ui
npx shadcn-ui@latest init  # follow prompts (yes to all defaults)

# Add required components
npx shadcn-ui@latest add button card input label select dialog progress \
  tabs accordion badge dropdown-menu tooltip

npm run dev
```

The app will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **pgAdmin**: http://localhost:5050

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string (asyncpg) | `postgresql+asyncpg://hiremate:hiremate_dev@localhost:5432/hiremate` |
| `SECRET_KEY` | JWT signing secret (generate with `openssl rand -hex 32`) | `abc123...` |
| `ALGORITHM` | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token TTL | `30` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token TTL | `7` |
| `ANTHROPIC_API_KEY` | Anthropic API key | `sk-ant-api03-...` |
| `CORS_ORIGINS` | JSON array of allowed frontend origins | `["http://localhost:5173"]` |
| `FRONTEND_URL` | Frontend URL for share/referral links | `http://localhost:5173` |
| `ENVIRONMENT` | `development` or `production` | `development` |

### Frontend (`frontend/.env`)

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:8000/api/v1` |
| `VITE_FRONTEND_URL` | Frontend base URL | `http://localhost:5173` |

## API Documentation

Interactive API docs available at `http://localhost:8000/docs` (Swagger UI).

All endpoints return:
- **Success**: `{ "success": true, "data": {...}, "message": "..." }`
- **Error**: `{ "success": false, "error": { "code": "...", "message": "..." } }`
- **List**: `{ "success": true, "data": [...], "pagination": {...} }`

### Endpoints Summary

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/v1/auth/register | Create account + return token |
| POST | /api/v1/auth/login | Login + set httpOnly cookie |
| POST | /api/v1/auth/refresh | Refresh access token |
| POST | /api/v1/auth/logout | Delete refresh cookie |
| GET | /api/v1/auth/me | Get current user |
| GET | /api/v1/sessions/config | Available roles/types/levels |
| POST | /api/v1/sessions/start | Start interview session |
| POST | /api/v1/sessions/{id}/respond | Submit answer |
| POST | /api/v1/sessions/{id}/complete | Complete session |
| GET | /api/v1/feedback/{session_id} | Get feedback (202 if processing) |
| GET | /api/v1/benchmark/me | Score history |
| GET | /api/v1/benchmark/percentile | Current percentile |
| GET | /api/v1/dashboard/stats | Dashboard KPIs |
| GET | /api/v1/referral/stats | Referral stats + link |
| POST | /api/v1/share/card | Generate public share card |
| GET | /api/v1/share/public/{token} | Public share card (no auth) |

## Project Structure

```
hiremate/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic/          # Database migrations
│   └── app/
│       ├── main.py       # FastAPI app + CORS
│       ├── config.py     # Settings (pydantic-settings)
│       ├── database.py   # Async engine + session factory
│       ├── dependencies.py # Auth dependencies
│       ├── models/       # SQLAlchemy 2.0 models (7 tables)
│       ├── schemas/      # Pydantic request/response schemas
│       ├── routers/      # FastAPI route handlers (9 routers)
│       ├── services/     # Business logic (AI, questions, benchmark)
│       └── utils/        # Security (JWT/bcrypt), pagination
├── frontend/
│   └── src/
│       ├── api/          # Axios API clients per domain
│       ├── store/        # Zustand stores (auth, session)
│       ├── hooks/        # React hooks (interview, feedback, benchmark)
│       ├── components/   # Reusable UI components
│       └── pages/        # Full page components (11 pages)
└── seed_data/
    └── questions.json    # 80+ real interview questions
```

## Plans & Limits

| Plan | Sessions/Month | Roles | Price |
|------|----------------|-------|-------|
| Free | 5 | PM + SWE | ₹0 |
| Pro | Unlimited | All 4 | ₹499/mo |
| Premium | Unlimited | All 4 + Growth Roadmap | ₹699/mo |
