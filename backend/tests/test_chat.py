import pytest
from typing import AsyncGenerator
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from unittest.mock import patch, AsyncMock, MagicMock

from app.main import app
from app.db import Base, get_db
from app.services.providers.base import LLMProvider

# In-memory SQLite for testing with StaticPool to share state across sessions
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
Base.metadata.create_all(bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


class MockProvider(LLMProvider):
    async def is_available(self) -> bool:
        return True

    async def list_models(self):
        return [
            {"id": "llama3", "name": "llama3 (Local)", "provider": "ollama", "available": True, "size": "4.7 GB"},
            {"id": "gpt-4o", "name": "OpenAI GPT-4o", "provider": "openai", "available": True},
        ]

    async def stream_chat(self, messages, model="mock-model") -> AsyncGenerator[str, None]:
        tokens = ["This ", "is ", "a ", "mocked ", "streamed ", "response."]
        for t in tokens:
            yield t


def test_health_check():
    with patch("app.main.OllamaProvider") as MockOllama, patch("app.main.OpenAIProvider") as MockOpenAI:
        MockOllama.return_value.is_available = AsyncMock(return_value=False)
        MockOpenAI.return_value.is_available = AsyncMock(return_value=True)

        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["ollama_status"] == "offline"
        assert data["openai_status"] == "configured"


def test_list_models():
    with patch("app.routers.models.OllamaProvider") as MockOllama, patch("app.routers.models.OpenAIProvider") as MockOpenAI:
        MockOllama.return_value.is_available = AsyncMock(return_value=True)
        MockOllama.return_value.list_models = AsyncMock(
            return_value=[
                {"id": "llama3", "name": "llama3 (Local)", "provider": "ollama", "available": True, "size": "4.7 GB"}
            ]
        )
        MockOpenAI.return_value.is_available = AsyncMock(return_value=True)
        MockOpenAI.return_value.list_models = AsyncMock(
            return_value=[
                {"id": "gpt-4o", "name": "OpenAI GPT-4o", "provider": "openai", "available": True}
            ]
        )

        response = client.get("/api/models")
        assert response.status_code == 200
        data = response.json()
        assert "models" in data
        assert isinstance(data["models"], list)
        assert any(m["provider"] == "openai" for m in data["models"])
        assert any(m["provider"] == "ollama" for m in data["models"])


def test_sessions_crud():
    # 1. Create a session
    create_res = client.post("/api/sessions", json={"title": "Legal Contract Review"})
    assert create_res.status_code == 201
    session_data = create_res.json()
    session_id = session_data["id"]
    assert session_data["title"] == "Legal Contract Review"

    # 2. List sessions
    list_res = client.get("/api/sessions")
    assert list_res.status_code == 200
    sessions = list_res.json()
    assert any(s["id"] == session_id for s in sessions)

    # 3. Get session details
    detail_res = client.get(f"/api/sessions/{session_id}")
    assert detail_res.status_code == 200
    assert detail_res.json()["id"] == session_id

    # 4. Update session title
    patch_res = client.patch(f"/api/sessions/{session_id}", json={"title": "Updated Contract Review"})
    assert patch_res.status_code == 200
    assert patch_res.json()["title"] == "Updated Contract Review"

    # 5. Delete session
    del_res = client.delete(f"/api/sessions/{session_id}")
    assert del_res.status_code == 200

    # Verify 404 after deletion
    get_after_del = client.get(f"/api/sessions/{session_id}")
    assert get_after_del.status_code == 404


@patch("app.routers.chat.get_provider")
def test_chat_streaming(mock_get_provider):
    mock_get_provider.return_value = MockProvider()

    req_payload = {
        "session_id": "stream-session-123",
        "message": "Summarize page 1 of the attached proposal",
        "provider": "openai",
        "model": "gpt-4o",
    }

    response = client.post("/api/chat", json=req_payload)
    assert response.status_code == 200
    assert "text/event-stream" in response.headers["content-type"]

    content = response.text
    assert "mocked" in content
    assert '"done": true' in content.lower()


def test_chat_validation_errors():
    # Empty message should fail validation
    invalid_req = {
        "session_id": "session-1",
        "message": "   ",
        "provider": "openai",
        "model": "gpt-4o",
    }
    response = client.post("/api/chat", json=invalid_req)
    assert response.status_code == 422

    # Invalid provider should fail validation
    invalid_provider_req = {
        "session_id": "session-1",
        "message": "Valid prompt",
        "provider": "unsupported_provider",
        "model": "gpt-4o",
    }
    response2 = client.post("/api/chat", json=invalid_provider_req)
    assert response2.status_code == 422


def test_document_upload_and_parse():
    file_content = b"Contract Agreement: This Agreement is entered into on Jan 1, 2026. Payment terms are net-30."
    response = client.post(
        "/api/documents/upload",
        data={"session_id": "doc-session-test"},
        files={"file": ("contract.txt", file_content, "text/plain")},
    )
    assert response.status_code == 201
    doc_data = response.json()
    assert doc_data["filename"] == "contract.txt"
    assert doc_data["file_type"] == "txt"
    assert doc_data["session_id"] == "doc-session-test"
    assert doc_data["id"] is not None

    list_res = client.get("/api/documents")
    assert list_res.status_code == 200
    assert any(d["id"] == doc_data["id"] for d in list_res.json())
