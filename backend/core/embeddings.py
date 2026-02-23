import hashlib
import math
import os
import random
from typing import Any

from supabase import Client

EMBEDDING_DIM = 1536


def _normalize(vector: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in vector))
    if norm == 0:
        return [0.0 for _ in vector]
    return [v / norm for v in vector]


def _hash_embedding(text: str, *, dim: int = EMBEDDING_DIM) -> list[float]:
    """
    Deterministic fallback embedding used when OpenAI is unavailable.
    It keeps similarity behavior stable across runs.
    """
    seed_hex = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
    seed = int(seed_hex, 16)
    rng = random.Random(seed)
    vector = [rng.uniform(-1.0, 1.0) for _ in range(dim)]
    return _normalize(vector)


def _fit_dim(vector: list[float], dim: int) -> list[float]:
    if len(vector) == dim:
        return vector
    if len(vector) > dim:
        return vector[:dim]
    return vector + [0.0 for _ in range(dim - len(vector))]


def generate_embedding(text: str, *, dim: int = EMBEDDING_DIM) -> list[float]:
    payload = (text or "").strip()
    if not payload:
        return [0.0 for _ in range(dim)]

    api_key = os.getenv("OPENAI_API_KEY")
    model = os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small")

    if api_key:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=api_key)
            res = client.embeddings.create(model=model, input=payload)
            embedding = [float(v) for v in res.data[0].embedding]
            return _fit_dim(_normalize(embedding), dim)
        except Exception as e:
            print(f"[Engine] OpenAI embedding failed, fallback to deterministic embedding: {e}")

    return _fit_dim(_hash_embedding(payload, dim=dim), dim)


def vector_to_pgvector(vector: list[float]) -> str:
    return "[" + ",".join(f"{float(v):.8f}" for v in vector) + "]"


def parse_embedding(value: Any) -> list[float] | None:
    if value is None:
        return None
    if isinstance(value, list):
        try:
            return [float(v) for v in value]
        except Exception:
            return None
    if isinstance(value, str):
        raw = value.strip()
        if raw.startswith("[") and raw.endswith("]"):
            raw = raw[1:-1]
        if not raw:
            return []
        try:
            return [float(part) for part in raw.split(",")]
        except Exception:
            return None
    return None


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b:
        return 0.0
    size = min(len(a), len(b))
    if size == 0:
        return 0.0
    dot = sum(a[i] * b[i] for i in range(size))
    na = math.sqrt(sum(a[i] * a[i] for i in range(size)))
    nb = math.sqrt(sum(b[i] * b[i] for i in range(size)))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


def build_idea_embedding_text(idea: dict[str, Any]) -> str:
    tags = idea.get("tags") or []
    if not isinstance(tags, list):
        tags = []
    enhanced = idea.get("enhanced_content")
    summary = ""
    if isinstance(enhanced, dict):
        summary = str(enhanced.get("summary") or "")

    parts = [
        str(idea.get("raw_input") or ""),
        str(idea.get("title") or ""),
        summary,
        " ".join(str(tag) for tag in tags),
    ]
    return "\n".join(part for part in parts if part).strip()


def _rpc_similar_ideas(
    supabase: Client,
    *,
    user_id: str,
    query_embedding: list[float],
    threshold: float,
    count: int,
    exclude_id: str | None,
) -> list[dict[str, Any]]:
    vector_literal = vector_to_pgvector(query_embedding)
    res = supabase.rpc(
        "match_ideas",
        {
            "query_embedding": vector_literal,
            "match_threshold": float(threshold),
            "match_count": int(count + 1),
            "p_user_id": user_id,
        },
    ).execute()

    rows = res.data or []
    normalized: list[dict[str, Any]] = []
    for row in rows:
        rid = str(row.get("id") or "")
        if exclude_id and rid == exclude_id:
            continue
        similarity = float(row.get("similarity") or 0.0)
        normalized.append(
            {
                "id": rid,
                "title": row.get("title"),
                "raw_input": row.get("raw_input"),
                "tags": row.get("tags") or [],
                "similarity": similarity,
            }
        )
    return normalized[:count]


def _python_similar_ideas(
    supabase: Client,
    *,
    user_id: str,
    query_embedding: list[float],
    threshold: float,
    count: int,
    exclude_id: str | None,
) -> list[dict[str, Any]]:
    res = (
        supabase.table("ideas")
        .select("id,title,raw_input,tags,embedding")
        .eq("user_id", user_id)
        .limit(300)
        .execute()
    )
    scored: list[dict[str, Any]] = []

    for row in (res.data or []):
        rid = str(row.get("id") or "")
        if exclude_id and rid == exclude_id:
            continue

        emb = parse_embedding(row.get("embedding"))
        if not emb:
            continue

        sim = cosine_similarity(query_embedding, emb)
        if sim < threshold:
            continue

        scored.append(
            {
                "id": rid,
                "title": row.get("title"),
                "raw_input": row.get("raw_input"),
                "tags": row.get("tags") or [],
                "similarity": float(sim),
            }
        )

    scored.sort(key=lambda item: item["similarity"], reverse=True)
    return scored[:count]


def find_similar_ideas(
    supabase: Client,
    *,
    user_id: str,
    query_embedding: list[float],
    threshold: float = 0.75,
    count: int = 5,
    exclude_id: str | None = None,
) -> list[dict[str, Any]]:
    try:
        result = _rpc_similar_ideas(
            supabase,
            user_id=user_id,
            query_embedding=query_embedding,
            threshold=threshold,
            count=count,
            exclude_id=exclude_id,
        )
        if result:
            return result
    except Exception as e:
        print(f"[Engine] match_ideas RPC unavailable, fallback to python similarity: {e}")

    try:
        return _python_similar_ideas(
            supabase,
            user_id=user_id,
            query_embedding=query_embedding,
            threshold=threshold,
            count=count,
            exclude_id=exclude_id,
        )
    except Exception as e:
        print(f"[Engine] python similarity fallback failed: {e}")
        return []
