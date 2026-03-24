# app/main.py
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import structlog
import time

from app.routers import index_router, analyze_router, health_router
from app.services.chroma_service import ChromaService

log = structlog.get_logger()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Wait for ChromaDB to be ready before accepting traffic
    for attempt in range(10):
        try:
            ChromaService.ensure_collections()
            log.info("chromadb_ready")
            break
        except Exception as e:
            log.warning("chromadb_not_ready", attempt=attempt, error=str(e))
            time.sleep(3)
    else:
        log.error("chromadb_unavailable_after_retries")
    log.info("ai_service_ready")
    yield

app = FastAPI(title="GitHub AI Debugger — AI Engine", version="1.0.0", lifespan=lifespan)

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

app.include_router(health_router.router)
app.include_router(index_router.router)
app.include_router(analyze_router.router)
