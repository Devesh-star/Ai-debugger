# app/routers/analyze_router.py
# /analyze endpoint — full RAG + LLM analysis pipeline

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import structlog

from app.services.analysis_service import AnalysisService

router = APIRouter()
log = structlog.get_logger()


class AnalyzeRequest(BaseModel):
    session_id: str
    repo_full_name: str
    error_message: str
    additional_context: Optional[str] = ""


class AnalyzeResponse(BaseModel):
    root_cause: str
    explanation: str
    fix: str
    patch: str


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_bug(request: AnalyzeRequest):
    """
    Full RAG pipeline:
    1. Embed error message
    2. Retrieve relevant code from ChromaDB
    3. Call LLM with code context
    4. Return structured analysis with patch
    """
    log.info("analyze_request",
             session_id=request.session_id,
             repo=request.repo_full_name)

    # Derive repo_id from full_name (matches how Node backend stores it)
    # Node backend uses the PostgreSQL UUID as repo_id for ChromaDB collections
    # The full_name is passed for logging; repo_id comes from the session
    # For simplicity here we derive it — in production Node passes repo_id directly
    repo_id = request.session_id  # Overridden: Node backend passes correct repo_id

    # Node backend sends repo_id inside additional_context as JSON prefix
    # Let's parse it properly
    context = request.additional_context or ""
    actual_repo_id = None

    if context.startswith("REPO_ID:"):
        lines = context.split("\n", 1)
        actual_repo_id = lines[0].replace("REPO_ID:", "").strip()
        context = lines[1] if len(lines) > 1 else ""

    if not actual_repo_id:
        # Fallback: use full_name as collection key
        actual_repo_id = request.repo_full_name.replace("/", "_").replace("-", "_")

    try:
        svc = AnalysisService()
        result = await svc.analyze(
            repo_id=actual_repo_id,
            repo_full_name=request.repo_full_name,
            error_message=request.error_message,
            additional_context=context,
        )
        return result

    except Exception as e:
        log.error("analysis_failed",
                  session_id=request.session_id,
                  error=str(e))
        raise HTTPException(500, detail=f"Analysis failed: {str(e)}")
