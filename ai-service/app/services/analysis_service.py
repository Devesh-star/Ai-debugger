# app/services/analysis_service.py
import os
import json
import re
from typing import Dict, Any

from openai import OpenAI
import structlog

from app.services.chroma_service import ChromaService
from app.services.embedding_service import EmbeddingService

log = structlog.get_logger()

client = OpenAI(
    api_key=os.getenv("OPENROUTER_API_KEY"),
    base_url="https://openrouter.ai/api/v1",
)


class AnalysisService:

    def __init__(self):
        self.embedding_service = EmbeddingService()

    async def analyze(self, repo_id, repo_full_name, error_message, additional_context=""):
        log.info("analysis_starting", repo=repo_full_name)

        query = f"{error_message}\n{additional_context}".strip()
        query_embedding = await self.embedding_service.embed_query(query)

        relevant_chunks = ChromaService.similarity_search(
            repo_id=repo_id, query_embedding=query_embedding, n_results=12
        )
        top_chunks = [c for c in relevant_chunks if c["similarity_score"] > 0.3][:8]
        if not top_chunks:
            top_chunks = relevant_chunks[:5]

        log.info("chunks_retrieved", count=len(top_chunks))

        system_prompt = self._build_system_prompt()
        user_prompt = self._build_user_prompt(repo_full_name, error_message, additional_context, top_chunks)
        raw = self._call_openrouter(system_prompt, user_prompt)
        result = self._parse_response(raw)

        log.info("analysis_complete", repo=repo_full_name)
        return result

    def _call_openrouter(self, system: str, user: str) -> str:
        for attempt in range(3):
            try:
                response = client.chat.completions.create(
                    model="openrouter/auto",
                    messages=[
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                    max_tokens=4096,
                    temperature=0.2,
                )
                return response.choices[0].message.content
            except Exception as e:
                log.error("openrouter_call_failed", attempt=attempt, error=str(e))
                if attempt == 2:
                    raise
        return ""

    def _build_system_prompt(self) -> str:
        return """You are an expert software engineer specializing in debugging.
Analyze the bug report and provided code, then respond ONLY with a valid JSON object — no markdown fences, no extra text.

Required JSON keys:
{
  "root_cause": "one sentence identifying the root cause",
  "explanation": "2-4 sentences explaining why this is a bug",
  "fix": "description of what changes fix the issue",
  "patch": "unified diff format patch, or empty string if not determinable"
}"""

    def _build_user_prompt(self, repo_full_name, error_message, additional_context, chunks) -> str:
        sections = []
        for i, chunk in enumerate(chunks, 1):
            sections.append(
                f"### Chunk {i} - {chunk['file_path']} "
                f"(lines {chunk['start_line']}-{chunk['end_line']})\n\n"
                f"```{chunk['language']}\n{chunk['content']}\n```"
            )
        prompt = f"## Repo: {repo_full_name}\n\n## Error\n```\n{error_message}\n```\n"
        if additional_context:
            prompt += f"\n## Context\n{additional_context}\n"
        prompt += "\n## Relevant Code\n\n" + "\n\n".join(sections)
        prompt += "\n\nRespond ONLY with the JSON object."
        return prompt

    def _parse_response(self, raw: str) -> Dict[str, Any]:
        cleaned = re.sub(r"^```(?:json)?\s*", "", raw.strip(), flags=re.MULTILINE)
        cleaned = re.sub(r"```\s*$", "", cleaned.strip()).strip()
        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError:
            return {"root_cause": "Could not parse AI response", "explanation": "Please retry.", "fix": "", "patch": ""}
        for key in ["root_cause", "explanation", "fix", "patch"]:
            if key not in data:
                data[key] = ""
        return data