import json
import os
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

TAVILY_ENDPOINT = "https://api.tavily.com/search"


def _clean_text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def _truncate(value: str, limit: int) -> str:
    if len(value) <= limit:
        return value
    return value[: limit - 4].rstrip() + " ..."


def tavily_search(query: str, max_results: int = 3) -> dict[str, Any] | None:
    api_key = os.environ.get("TAVILY_API_KEY", "").strip()
    if not api_key:
        return None

    normalized_query = _clean_text(query)
    if len(normalized_query) < 5:
        return None

    payload = {
        "api_key": api_key,
        "query": normalized_query,
        "search_depth": "advanced",
        "max_results": max(1, min(max_results, 5)),
        "include_answer": True,
        "include_raw_content": False,
    }

    req = Request(
        TAVILY_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urlopen(req, timeout=8) as res:
            raw = json.loads(res.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError) as e:
        print(f"[Engine Research] Tavily request failed: {e}")
        return None
    except Exception as e:
        print(f"[Engine Research] Unexpected Tavily error: {e}")
        return None

    answer = _truncate(_clean_text(raw.get("answer")), 480)
    sources: list[dict[str, str]] = []

    for item in raw.get("results", []) or []:
        title = _truncate(_clean_text(item.get("title")), 120)
        url = _clean_text(item.get("url"))
        snippet = _truncate(_clean_text(item.get("content")), 260)

        if not (title or url or snippet):
            continue
        sources.append(
            {
                "title": title or "Untitled source",
                "url": url,
                "snippet": snippet,
            }
        )
        if len(sources) >= max_results:
            break

    if not answer and not sources:
        return None

    return {
        "query": normalized_query,
        "answer": answer,
        "sources": sources,
    }


def build_research_context(query: str, max_results: int = 3) -> str:
    data = tavily_search(query=query, max_results=max_results)
    if not data:
        return ""

    lines = [f"Research Query: {data['query']}"]

    if data.get("answer"):
        lines.append(f"Tavily Answer: {data['answer']}")

    sources = data.get("sources") or []
    if sources:
        lines.append("Sources:")
        for idx, source in enumerate(sources, start=1):
            title = source.get("title", "Untitled source")
            url = source.get("url", "")
            snippet = source.get("snippet", "")
            lines.append(f"[{idx}] {title} | {snippet} | {url}")

    return "\n".join(lines)
