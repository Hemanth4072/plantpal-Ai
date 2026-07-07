import json
from typing import AsyncIterator

import httpx

from app.config import get_settings

settings = get_settings()

OLLAMA_TIMEOUT = httpx.Timeout(connect=10.0, read=300.0, write=30.0, pool=10.0)
KEEP_ALIVE = "15m"


def _base() -> str:
    return settings.ollama_base_url.rstrip("/")


async def check_ollama_available() -> tuple[bool, str]:
    """Return (reachable, detail) — used for health checks and startup warmup."""
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(5.0)) as client:
            resp = await client.get(f"{_base()}/api/tags")
            resp.raise_for_status()
            models = [m.get("name", "") for m in resp.json().get("models", [])]
            model = settings.ollama_model
            if not any(m == model or m.startswith(f"{model}:") for m in models):
                return False, f"model '{model}' not pulled — run: ollama pull {model}"
            return True, model
    except (httpx.ConnectError, httpx.ConnectTimeout) as e:
        return False, f"not reachable at {settings.ollama_base_url}: {e}"
    except httpx.HTTPStatusError as e:
        return False, f"HTTP {e.response.status_code}"


async def warmup_ollama() -> None:
    """Load the model into memory on startup so the first chat reply is fast."""
    ok, _ = await check_ollama_available()
    if not ok:
        return
    try:
        async with httpx.AsyncClient(timeout=OLLAMA_TIMEOUT) as client:
            await client.post(
                f"{_base()}/api/chat",
                json={
                    "model": settings.ollama_model,
                    "messages": [{"role": "user", "content": "hi"}],
                    "stream": False,
                    "keep_alive": KEEP_ALIVE,
                    "options": {"num_predict": 1},
                },
            )
    except Exception:
        pass


async def generate_ollama(prompt: str, system: str | None = None) -> str:
    messages: list[dict] = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    async with httpx.AsyncClient(timeout=OLLAMA_TIMEOUT) as client:
        resp = await client.post(
            f"{_base()}/api/chat",
            json={
                "model": settings.ollama_model,
                "messages": messages,
                "stream": False,
                "keep_alive": KEEP_ALIVE,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return (data.get("message", {}).get("content") or "").strip()


async def stream_ollama(prompt: str, system: str | None = None) -> AsyncIterator[str]:
    messages: list[dict] = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})

    async with httpx.AsyncClient(timeout=OLLAMA_TIMEOUT) as client:
        async with client.stream(
            "POST",
            f"{_base()}/api/chat",
            json={
                "model": settings.ollama_model,
                "messages": messages,
                "stream": True,
                "keep_alive": KEEP_ALIVE,
            },
        ) as resp:
            resp.raise_for_status()
            async for line in resp.aiter_lines():
                if not line:
                    continue
                try:
                    chunk = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if chunk.get("done"):
                    break
                piece = chunk.get("message", {}).get("content")
                if piece:
                    yield piece
