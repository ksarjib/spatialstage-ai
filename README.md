# SpatialStage AI

AI-powered 3D Virtual Staging & Interior Design SaaS for real estate agents.

Hybrid high-contrast studio: crisp white chrome + moody dark 3D viewport with procedural furniture, AI layout generation (with local fallbacks), and 2D photo projection.

## Quick Start

### Frontend only (recommended for local demo)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

The app works fully offline with procedural furniture and local layout heuristics.

### Backend (AI Worker)

```bash
cd ai-worker
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # optional: add FAL_KEY and OPENAI_API_KEY
uvicorn main:app --reload
```

API runs on http://localhost:8000

- `GET /health`
- `POST /api/stage-room`

Without API keys the worker falls back to a rule-based spatial layout engine.

### Full stack with Docker

```bash
docker-compose up --build
```

Frontend: http://localhost:5173  
AI Worker: http://localhost:8000

## Features

- Upload 2D room photo or load sample
- AI Staging Studio with natural language + style presets
- Click-to-add furniture catalog (procedural meshes, no external assets required)
- Interactive 3D viewport with selection rings, grid snap, walkway clearance check
- Object Inspector: position, rotation, materials, duplicate/delete
- Before/After export modal with PNG download
- Graceful degradation when AI services are unavailable

## Database

See `supabase/schema.sql` for the full PostgreSQL schema with Row-Level Security.

## Tech

- Frontend: Vite + React 18 + TypeScript + Tailwind + Three.js / R3F / Drei
- Backend: FastAPI + Pydantic + fal-client + OpenAI (optional)
- Design: Pure white chrome (#FFFFFF / #FAFAFA), obsidian viewport (#0B0F19), sky-cyan accents (#38BDF8)
