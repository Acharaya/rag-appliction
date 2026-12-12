import json
from typing import AsyncGenerator
from fastapi import APIRouter, Depends, Request, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import ChatMessage
from app.rate_limit import limiter
from app.schemas import ChatRequest
from app.services.memory import MemoryService
from app.services.providers import get_provider
from app.services.providers.base import LLMProviderError, ProviderUnavailableError

router = APIRouter(prefix="/api", tags=["Chat"])


@router.post("/chat")
@limiter.limit(f"{settings.RATE_LIMIT_PER_MINUTE}/minute")
async def chat_stream(
    request: Request,
    chat_req: ChatRequest,
    db: Session = Depends(get_db),
):
    """
    Streaming chat endpoint providing token-by-token Server-Sent Events (SSE).
    Context retention, domain restrictions, and message persistence are automatically managed.
    """
    memory_service = MemoryService(db)

    # Validate provider name
    try:
        provider_instance = get_provider(chat_req.provider)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Build contextual message payload BEFORE persisting current user message to avoid duplicating it
    context_messages = memory_service.get_context_messages(
        session_id=chat_req.session_id,
        current_message=chat_req.message,
        provider=chat_req.provider,
    )

    # Persist user message unless retrying an immediately preceding unanswered identical prompt
    last_msg = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == chat_req.session_id)
        .order_by(ChatMessage.timestamp.desc())
        .first()
    )
    if not (last_msg and last_msg.role == "user" and last_msg.content.strip() == chat_req.message.strip()):
        memory_service.add_message(
            session_id=chat_req.session_id,
            role="user",
            content=chat_req.message,
            provider=chat_req.provider,
            model=chat_req.model,
        )

    async def event_generator() -> AsyncGenerator[str, None]:
        assistant_reply_chunks = []
        try:
            async for token in provider_instance.stream_chat(
                messages=context_messages,
                model=chat_req.model,
            ):
                assistant_reply_chunks.append(token)
                # Stream token as SSE payload
                yield f"data: {json.dumps({'token': token})}\n\n"

            # Stream finished cleanly - persist assistant message to database
            full_reply = "".join(assistant_reply_chunks).strip()
            if full_reply:
                # Use a fresh db session in streaming context to prevent connection pool leaks
                from app.db import SessionLocal
                with SessionLocal() as stream_db:
                    stream_memory = MemoryService(stream_db)
                    stream_memory.add_message(
                        session_id=chat_req.session_id,
                        role="assistant",
                        content=full_reply,
                        provider=chat_req.provider,
                        model=chat_req.model,
                    )

            # Signal completion to client
            yield f"data: {json.dumps({'done': True, 'session_id': chat_req.session_id})}\n\n"

        except (ProviderUnavailableError, LLMProviderError) as e:
            yield f"data: {json.dumps({'error': str(e), 'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': f'Internal streaming error: {str(e)}', 'done': True})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
