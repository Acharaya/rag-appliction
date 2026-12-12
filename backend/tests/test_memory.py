import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.db import Base
from app.models import ChatSession, ChatMessage
from app.services.memory import (
    MemoryService,
    auto_generate_title,
    build_compact_summary,
    select_relevant_document_text,
)
from app.config import settings


@pytest.fixture
def test_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


def test_auto_generate_title():
    title = auto_generate_title("What are the key contractual liabilities in this NDA agreement?")
    assert len(title) <= 40
    assert "contractual" in title.lower()

    short_title = auto_generate_title("Hello world")
    assert short_title == "Hello world"


def test_memory_add_message_and_title(test_db):
    memory = MemoryService(test_db)
    session_id = "test-session-1"

    msg = memory.add_message(
        session_id=session_id,
        role="user",
        content="Analyze the revenue growth in Q3 financial statement",
    )

    assert msg.id is not None
    assert msg.role == "user"
    assert msg.session_id == session_id

    # Verify session title was automatically updated from first user message
    session = memory.get_or_create_session(session_id)
    assert session.title != "New Chat"
    assert "revenue growth" in session.title.lower()


def test_memory_get_context_messages(test_db):
    memory = MemoryService(test_db)
    session_id = "test-session-2"

    memory.add_message(session_id=session_id, role="user", content="Question 1")
    memory.add_message(session_id=session_id, role="assistant", content="Answer 1")

    context = memory.get_context_messages(session_id=session_id, current_message="Question 2")

    # Context should contain system prompt, previous messages, and current prompt
    assert len(context) >= 4
    assert context[0]["role"] == "system"
    assert context[-1]["role"] == "user"
    assert context[-1]["content"] == "Question 2"


def test_summarization_on_long_history(test_db):
    memory = MemoryService(test_db)
    session_id = "test-session-3"

    # Add 16 messages (exceeding SUMMARIZATION_THRESHOLD=14)
    for i in range(16):
        role = "user" if i % 2 == 0 else "assistant"
        memory.add_message(
            session_id=session_id,
            role=role,
            content=f"Message {i}: Detailed discussion on topic {i}",
        )

    # Calling get_context_messages triggers memory consolidation
    context = memory.get_context_messages(session_id=session_id, current_message="Final follow-up")

    session = memory.get_or_create_session(session_id)
    assert session.summary is not None
    assert "Earlier Discussion Points" in session.summary

    # Ensure system summary notice is included in the payload
    roles = [msg["role"] for msg in context]
    assert "system" in roles


def test_select_relevant_document_text():
    filler = "General boilerplate background paragraph.\n" * 60
    target_section = "\nSection 9: Termination fee is strictly capped at $25,000 USD.\n"
    long_doc = "Overview of the Master Agreement.\n" + filler + target_section + filler

    extracted = select_relevant_document_text(long_doc, "What is the termination fee?", max_chars=2500)
    assert len(extracted) <= 2800
    assert "Overview of the Master Agreement" in extracted
    assert "Termination fee is strictly capped" in extracted
