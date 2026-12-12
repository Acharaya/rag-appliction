from contextlib import asynccontextmanager
from datetime import datetime, timezone
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.db import init_db
from app.rate_limit import limiter
from app.schemas import HealthResponse
from app.services.providers.openai_provider import OpenAIProvider
from app.services.providers.ollama_provider import OllamaProvider

from app.routers.chat import router as chat_router
from app.routers.sessions import router as sessions_router
from app.routers.models import router as models_router
from app.routers.documents import router as documents_router
from app.routers.auth import router as auth_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize Database tables
    init_db()
    yield
    # Shutdown logic if any


app = FastAPI(
    title="DocuMind Context-Aware AI Chatbot API",
    description="Full-stack AI Chatbot with Token Streaming, Memory Retention, and Multi-Document RAG",
    version="1.0.0",
    lifespan=lifespan,
)

# Register slowapi rate limit error handler
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(auth_router)
app.include_router(chat_router)
app.include_router(sessions_router)
app.include_router(models_router)
app.include_router(documents_router)


@app.get("/api/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    """System health check endpoint."""
    openai_ok = await OpenAIProvider().is_available()
    ollama_ok = await OllamaProvider().is_available()

    return HealthResponse(
        status="healthy",
        ollama_status="online" if ollama_ok else "offline",
        openai_status="configured" if openai_ok else "missing_key",
        timestamp=datetime.now(timezone.utc),
    )


@app.get("/", tags=["Root"])
def root_redirect():
    return {
        "name": "DocuMind Context-Aware AI API",
        "docs_url": "/docs",
        "health_url": "/api/health",
        "status": "online",
    }
