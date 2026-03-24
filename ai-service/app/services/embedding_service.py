# app/services/embedding_service.py
# Local embeddings using sentence-transformers — no API key needed

import hashlib
import os
from typing import List, Dict, Any

import structlog

log = structlog.get_logger()

CHUNK_SIZE_LINES = 60
CHUNK_OVERLAP_LINES = 10

LANGUAGE_MAP = {
    ".ts": "typescript", ".tsx": "typescript",
    ".js": "javascript", ".jsx": "javascript",
    ".py": "python", ".java": "java", ".go": "go",
    ".rs": "rust", ".rb": "ruby", ".php": "php",
    ".cs": "csharp", ".cpp": "cpp", ".c": "c",
    ".vue": "vue", ".html": "html", ".css": "css",
    ".sql": "sql", ".sh": "bash", ".md": "markdown",
}

# Lazy-load the model so startup is fast
_model = None

def get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        log.info("loading_embedding_model")
        _model = SentenceTransformer("all-MiniLM-L6-v2")
        log.info("embedding_model_loaded")
    return _model


class EmbeddingService:

    def chunk_file(self, file_path: str, content: str, repo_id: str) -> List[Dict[str, Any]]:
        ext = os.path.splitext(file_path)[1].lower()
        language = LANGUAGE_MAP.get(ext, "unknown")
        content = content.strip()
        if not content:
            return []

        lines = content.split("\n")
        chunks = []
        start = 0

        while start < len(lines):
            end = min(start + CHUNK_SIZE_LINES, len(lines))
            chunk_content = "\n".join(lines[start:end]).strip()
            if chunk_content:
                chunk_id = hashlib.sha256(
                    f"{repo_id}:{file_path}:{start}:{end}".encode()
                ).hexdigest()[:32]
                chunks.append({
                    "id": chunk_id,
                    "content": f"// File: {file_path}\n{chunk_content}",
                    "file_path": file_path,
                    "start_line": start + 1,
                    "end_line": end,
                    "language": language,
                })
            if end >= len(lines):
                break
            start = end - CHUNK_OVERLAP_LINES

        return chunks

    async def generate_embeddings(self, texts: List[str]) -> List[List[float]]:
        model = get_model()
        embeddings = model.encode(texts, batch_size=32, show_progress_bar=False)
        return embeddings.tolist()

    async def embed_query(self, query: str) -> List[float]:
        model = get_model()
        embedding = model.encode([query])
        return embedding[0].tolist()
