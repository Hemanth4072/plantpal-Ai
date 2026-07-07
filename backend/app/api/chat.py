import json

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from app.schemas import ChatRequest, ChatResponse
from app.services.ollama_service import check_ollama_available, generate_ollama, stream_ollama
from app.services.plant_chat_offline import offline_plant_reply
from app.utils.security import get_current_user
from app.models.user import User

router = APIRouter(prefix="/chat", tags=["chat"])

SYSTEM_PROMPT = (
    "You are Plant Pal AI, a concise, practical assistant for home gardeners and small-scale growers. "
    "Give safe, general guidance — remind users to confirm diagnoses with local extension services when unsure. "
    "Prefer bullet points for care steps. Stay under 400 words unless the user asks for detail."
)


@router.get("/status")
async def chat_status(_: User = Depends(get_current_user)) -> dict:
    ok, detail = await check_ollama_available()
    return {"ollama_available": ok, "model": detail if ok else None, "detail": detail}


@router.post("/stream")
async def chat_stream(body: ChatRequest, current: User = Depends(get_current_user)):
    prompt = body.message.strip()

    async def event_generator():
        try:
            async for piece in stream_ollama(prompt, system=SYSTEM_PROMPT):
                yield f"data: {json.dumps(piece)}\n\n"
            yield "data: [DONE]\n\n"
        except (httpx.ConnectError, httpx.ConnectTimeout):
            fallback = offline_plant_reply(prompt)
            yield f"data: {json.dumps(fallback)}\n\n"
            yield "data: [DONE]\n\n"
        except httpx.HTTPStatusError as e:
            if e.response.status_code >= 500 or e.response.status_code == 404:
                fallback = offline_plant_reply(prompt)
                yield f"data: {json.dumps(fallback)}\n\n"
                yield "data: [DONE]\n\n"
            else:
                err = f"Ollama error: {e.response.text[:200]}"
                yield f"data: {json.dumps(err)}\n\n"
                yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("", response_model=ChatResponse)
async def chat(body: ChatRequest, current: User = Depends(get_current_user)) -> ChatResponse:
    prompt = body.message.strip()
    try:
        reply = await generate_ollama(prompt, system=SYSTEM_PROMPT)
    except httpx.ReadTimeout:
        raise HTTPException(
            status_code=504,
            detail="Ollama is responding slowly — try again or use the streaming chat panel.",
        ) from None
    except (httpx.ConnectError, httpx.ConnectTimeout):
        reply = offline_plant_reply(prompt)
    except httpx.HTTPStatusError as e:
        if e.response.status_code >= 500 or e.response.status_code == 404:
            reply = offline_plant_reply(prompt)
        else:
            raise HTTPException(status_code=502, detail=f"Ollama error: {e.response.text[:500]}") from e
    if not reply:
        reply = offline_plant_reply(prompt)
    return ChatResponse(reply=reply)
