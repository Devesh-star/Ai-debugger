# app/services/chroma_service.py
# Manages ChromaDB collections: stores code embeddings and performs similarity search

import os
from typing import List, Dict, Any
import chromadb
import structlog

log = structlog.get_logger()

CHROMA_HOST = os.getenv("CHROMA_HOST", "localhost")
CHROMA_PORT = int(os.getenv("CHROMA_PORT", "8000"))

COLLECTION_PREFIX = "repo_"

class ChromaService:
    """Singleton wrapper around ChromaDB HTTP client."""

    _client = None  # chromadb.HttpClient instance

    @classmethod
    def get_client(cls) -> chromadb.HttpClient:
        if cls._client is None:
            cls._client = chromadb.HttpClient(
                host=CHROMA_HOST,
                port=CHROMA_PORT,
            )
        return cls._client

    @classmethod
    def ensure_collections(cls):
        """Called at startup to verify ChromaDB is reachable."""
        try:
            client = cls.get_client()
            client.heartbeat()
            log.info("chromadb_connected", host=CHROMA_HOST, port=CHROMA_PORT)
        except Exception as e:
            log.error("chromadb_connection_failed", error=str(e))
            raise

    @classmethod
    def get_or_create_collection(cls, repo_id: str) -> chromadb.Collection:
        """Get or create a per-repository collection."""
        client = cls.get_client()
        collection_name = f"{COLLECTION_PREFIX}{repo_id.replace('-', '_')}"
        return client.get_or_create_collection(
            name=collection_name,
            metadata={"hnsw:space": "cosine"},  # cosine similarity for code
        )

    @classmethod
    def upsert_chunks(
        cls,
        repo_id: str,
        chunks: List[Dict[str, Any]],
        embeddings: List[List[float]],
    ):
        """
        Upsert code chunks with their embeddings into ChromaDB.

        Args:
            repo_id: Unique repository identifier
            chunks: List of {id, content, file_path, start_line, end_line}
            embeddings: Corresponding embedding vectors
        """
        collection = cls.get_or_create_collection(repo_id)

        ids = [c["id"] for c in chunks]
        documents = [c["content"] for c in chunks]
        # ChromaDB 0.6.x metadata values must be str, int, float, or bool — no None
        metadatas = [
            {
                "file_path": str(c["file_path"]),
                "start_line": int(c["start_line"]),
                "end_line": int(c["end_line"]),
                "language": str(c.get("language", "unknown")),
            }
            for c in chunks
        ]

        # ChromaDB 0.6.x requires plain Python lists, not numpy arrays
        safe_embeddings = [
            e.tolist() if hasattr(e, "tolist") else list(e)
            for e in embeddings
        ]

        # Upsert in batches of 100 to avoid memory spikes
        batch_size = 100
        for i in range(0, len(ids), batch_size):
            collection.upsert(
                ids=ids[i : i + batch_size],
                documents=documents[i : i + batch_size],
                embeddings=safe_embeddings[i : i + batch_size],
                metadatas=metadatas[i : i + batch_size],
            )

        log.info("chunks_upserted", repo_id=repo_id, count=len(ids))

    @classmethod
    def similarity_search(
        cls,
        repo_id: str,
        query_embedding: List[float],
        n_results: int = 10,
    ) -> List[Dict[str, Any]]:
        """
        Retrieve the top-k most similar code chunks for a query embedding.

        Returns list of {content, file_path, start_line, end_line, distance}
        """
        collection = cls.get_or_create_collection(repo_id)

        results = collection.query(
            query_embeddings=[query_embedding.tolist() if hasattr(query_embedding, 'tolist') else list(query_embedding)],
            n_results=min(n_results, collection.count() or 1),
            include=["documents", "metadatas", "distances"],
        )

        chunks = []
        if results["documents"] and results["documents"][0]:
            for doc, meta, dist in zip(
                results["documents"][0],
                results["metadatas"][0],
                results["distances"][0],
            ):
                chunks.append({
                    "content": doc,
                    "file_path": meta.get("file_path", ""),
                    "start_line": meta.get("start_line", 0),
                    "end_line": meta.get("end_line", 0),
                    "language": meta.get("language", "unknown"),
                    "similarity_score": 1 - dist,  # cosine distance → similarity
                })

        # Sort by similarity descending
        chunks.sort(key=lambda x: x["similarity_score"], reverse=True)
        return chunks

    @classmethod
    def delete_collection(cls, repo_id: str):
        """Delete a repo's collection (e.g. when repo is removed)."""
        client = cls.get_client()
        collection_name = f"{COLLECTION_PREFIX}{repo_id.replace('-', '_')}"
        try:
            client.delete_collection(collection_name)
            log.info("collection_deleted", repo_id=repo_id)
        except Exception:
            pass  # Collection may not exist
