# GitHub AI Debugging Assistant

A production-ready AI-powered debugging platform that analyzes bugs in GitHub repositories,
generates fixes using LLMs, and automatically creates pull requests.

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│  Next.js 14     │───▶│  Node.js/Express │───▶│  Python FastAPI  │
│  Frontend       │    │  Backend API     │    │  AI Engine       │
└─────────────────┘    └──────────────────┘    └──────────────────┘
                               │                        │
              ┌────────────────┼────────────────────┐   │
              ▼                ▼                    ▼   ▼
        PostgreSQL           Redis              ChromaDB
        (metadata)        (job queue)         (embeddings)
```

## Services

| Service | Port | Description |
|---------|------|-------------|
| `frontend` | 3000 | Next.js 14 UI |
| `backend` | 4000 | Node.js/Express REST API |
| `ai-service` | 8000 | Python FastAPI AI engine |
| `postgres` | 5432 | PostgreSQL database |
| `redis` | 6379 | Redis job queue |
| `chromadb` | 8001 | Vector database |

## Quick Start

```bash
# 1. Clone and configure
cp .env.example .env
# Fill in .env with your GitHub OAuth app credentials and OpenAI key

# 2. Start all services
docker-compose up --build

# 3. Navigate to http://localhost:3000
```

## Environment Variables

See `.env.example` for all required variables.

## Development

```bash
# Frontend
cd frontend && npm install && npm run dev

# Backend
cd backend && npm install && npm run dev

# AI Service
cd ai-service && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000
```
