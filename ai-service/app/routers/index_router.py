# app/routers/index_router.py
# /index endpoint — receives file list from Node backend, chunks and embeds them

from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import List
import structlog

from app.services.embedding_service import EmbeddingService
from app.services.chroma_service import ChromaService

router = APIRouter()
log = structlog.get_logger()


class FilePayload(BaseModel):
    path: str
    content: str


class IndexRequest(BaseModel):
    repo_id: str
    repo_full_name: str
    files: List[FilePayload]


@router.post("/index", status_code=202)
async def index_repository(request: IndexRequest, background_tasks: BackgroundTasks):
    """
    Receive repository files from the Node backend, chunk them,
    generate embeddings, and store in ChromaDB.

    This runs synchronously (Node backend calls with a long timeout).
    """
    log.info("index_request_received",
             repo=request.repo_full_name,
             file_count=len(request.files))

    try:
        embedding_svc = EmbeddingService()

        # ─── 1. Chunk all files ──────────────────────────────────
        all_chunks = []
        for file in request.files:
            chunks = embedding_svc.chunk_file(
                file_path=file.path,
                content=file.content,
                repo_id=request.repo_id,
            )
            all_chunks.extend(chunks)

        if not all_chunks:
            raise HTTPException(400, detail="No indexable content found in files")

        log.info("chunking_complete",
                 repo=request.repo_full_name,
                 chunks=len(all_chunks))

        # ─── 2. Generate embeddings for all chunks ────────────────
        texts = [c["content"] for c in all_chunks]
        embeddings = await embedding_svc.generate_embeddings(texts)

        # ─── 3. Upsert into ChromaDB ─────────────────────────────
        ChromaService.upsert_chunks(
            repo_id=request.repo_id,
            chunks=all_chunks,
            embeddings=embeddings,
        )

        return {
            "status": "success",
            "repo_id": request.repo_id,
            "files_processed": len(request.files),
            "chunks_indexed": len(all_chunks),
        }

    except Exception as e:
        log.error("indexing_failed", repo=request.repo_full_name, error=str(e))
        raise HTTPException(500, detail=f"Indexing failed: {str(e)}")
