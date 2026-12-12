import re
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models import ChatSession, ChatMessage, Document
from app.config import settings


def select_relevant_document_text(full_text: str, query: str, max_chars: int) -> str:
    """
    When a document exceeds max_chars, extract the most query-relevant chunks
    along with the opening context so local models stay fast and accurate.
    """
    if len(full_text) <= max_chars:
        return full_text

    # Split into ~1000-char chunks respecting paragraph/line boundaries
    chunk_size = 1000
    chunks: List[str] = []
    start = 0
    while start < len(full_text):
        end = min(start + chunk_size, len(full_text))
        if end < len(full_text):
            split_at = full_text.rfind("\n", start + 500, end)
            if split_at > start:
                end = split_at
        chunks.append(full_text[start:end].strip())
        start = end

    if not chunks:
        return full_text[:max_chars]

    query_terms = set(re.findall(r"[a-z0-9]{3,}", query.lower()))
    scored = []
    for idx, chunk in enumerate(chunks):
        chunk_lower = chunk.lower()
        hits = sum(chunk_lower.count(term) for term in query_terms)
        # Always include opening chunk as baseline context
        score = hits + (1000 if idx == 0 else 0)
        scored.append((score, idx, chunk))

    scored.sort(key=lambda item: item[0], reverse=True)

    selected = []
    used_chars = 0
    for _, idx, chunk in scored:
        if used_chars + len(chunk) + 20 > max_chars and selected:
            continue
        selected.append((idx, chunk))
        used_chars += len(chunk) + 20
        if used_chars >= max_chars:
            break

    # Restore original document order
    selected.sort(key=lambda item: item[0])
    combined = "\n\n[...]\n\n".join(chunk for _, chunk in selected)
    return combined + "\n\n...[Relevant excerpts selected to fit model context budget]..."


def auto_generate_title(content: str) -> str:
    """Generate a clean, readable session title from the first message."""
    first_line = content.strip().split("\n")[0]
    cleaned = "".join(c for c in first_line if c.isalnum() or c in " -_.,?").strip()
    if len(cleaned) > 40:
        return cleaned[:37].rsplit(" ", 1)[0] + "..."
    return cleaned or "New Chat"


def build_compact_summary(existing_summary: Optional[str], older_messages: List[ChatMessage]) -> str:
    """
    Summarizes older messages into a compact context summary.
    Works deterministically and fast, ensuring context retention without exceeding token budgets.
    """
    summary_lines = []
    if existing_summary:
        summary_lines.append(f"Prior Context: {existing_summary.strip()}")

    summary_lines.append("Earlier Discussion Points:")
    for msg in older_messages:
        role = "User" if msg.role == "user" else "Assistant"
        # Truncate each older message snippet to maintain high density
        snippet = msg.content.strip().replace("\n", " ")
        if len(snippet) > 120:
            snippet = snippet[:117] + "..."
        summary_lines.append(f"- {role}: {snippet}")

    return "\n".join(summary_lines)


class MemoryService:
    def __init__(self, db: Session):
        self.db = db

    def get_or_create_session(self, session_id: str) -> ChatSession:
        """Fetch existing session or create a new one with given session_id."""
        chat_session = self.db.query(ChatSession).filter(ChatSession.id == session_id).first()
        if not chat_session:
            chat_session = ChatSession(id=session_id, title="New Chat")
            self.db.add(chat_session)
            self.db.commit()
            self.db.refresh(chat_session)
        return chat_session

    def add_message(
        self,
        session_id: str,
        role: str,
        content: str,
        provider: Optional[str] = None,
        model: Optional[str] = None,
    ) -> ChatMessage:
        """Store a new message and auto-update session title on first message."""
        session = self.get_or_create_session(session_id)
        msg = ChatMessage(
            session_id=session_id,
            role=role,
            content=content,
            provider=provider,
            model=model,
        )
        self.db.add(msg)

        # If this is the first user message, update session title
        if role == "user" and session.title in ("New Chat", "New Conversation"):
            session.title = auto_generate_title(content)

        self.db.commit()
        self.db.refresh(msg)
        return msg

    def manage_memory_and_summarize(self, session: ChatSession, all_messages: List[ChatMessage]) -> None:
        """
        When message history exceeds SUMMARIZATION_THRESHOLD, summarize the older messages
        into session.summary and keep the most recent MAX_HISTORY_MESSAGES.
        """
        max_recent = settings.MAX_HISTORY_MESSAGES
        threshold = settings.SUMMARIZATION_THRESHOLD

        if len(all_messages) > threshold:
            older_messages = all_messages[:-max_recent]
            new_summary = build_compact_summary(session.summary, older_messages)
            session.summary = new_summary
            self.db.commit()

    def get_context_messages(
        self,
        session_id: str,
        current_message: str,
        provider: str = "openai",
    ) -> List[Dict[str, str]]:
        """
        Builds the context payload for the LLM:
        1. System prompt (domain-specific from config/file)
        2. Accumulated conversation summary (if available)
        3. Document context (if documents uploaded to this session)
        4. Recent N messages (default 10)
        5. Current user prompt
        """
        session = self.get_or_create_session(session_id)
        all_messages: List[ChatMessage] = (
            self.db.query(ChatMessage)
            .filter(ChatMessage.session_id == session_id)
            .order_by(ChatMessage.timestamp.asc())
            .all()
        )

        # Check if summarization is required
        self.manage_memory_and_summarize(session, all_messages)

        context_payload: List[Dict[str, str]] = []

        # 1. System prompt
        system_prompt = settings.get_system_prompt()
        context_payload.append({"role": "system", "content": system_prompt})

        # 2. Attached documents context (RAG/Document intelligence)
        documents: List[Document] = (
            self.db.query(Document)
            .filter(Document.session_id == session_id)
            .order_by(Document.created_at.asc())
            .all()
        )
        if documents:
            # Keep local Ollama prompts compact so CPU inference responds promptly without overflowing 4k ctx
            total_doc_budget = 6000 if (provider or "").lower() == "ollama" else 15000
            per_doc_budget = max(1500, total_doc_budget // len(documents))
            doc_context_parts = []
            for doc in documents:
                text_snippet = select_relevant_document_text(
                    doc.extracted_text,
                    current_message,
                    per_doc_budget,
                )
                doc_context_parts.append(
                    f"### Document: {doc.filename} (Type: {doc.file_type}, Size: {doc.file_size} bytes)\n{text_snippet}"
                )

            docs_intro = (
                "[KNOWLEDGE BASE / ATTACHED DOCUMENTS FOR THIS CHAT SESSION]\n"
                "The user has uploaded the following document(s) to this session. "
                "Base your analysis, citations, answers, and summaries primarily on this content:\n\n"
                + "\n\n".join(doc_context_parts)
            )
            context_payload.append({"role": "system", "content": docs_intro})

        # 3. Compact conversation summary
        if session.summary:
            summary_notice = (
                "[CONVERSATION SUMMARY OF EARLIER MESSAGES]\n"
                f"{session.summary}\n"
                "(Use this summary to recall past preferences, topics, and decisions made earlier.)"
            )
            context_payload.append({"role": "system", "content": summary_notice})

        # 4. Recent history (Last N messages), avoiding trailing duplicate on retry
        recent_messages = all_messages[-settings.MAX_HISTORY_MESSAGES :]
        if (
            recent_messages
            and recent_messages[-1].role == "user"
            and recent_messages[-1].content.strip() == current_message.strip()
        ):
            recent_messages = recent_messages[:-1]

        for msg in recent_messages:
            context_payload.append({"role": msg.role, "content": msg.content})

        # 5. Current user message
        context_payload.append({"role": "user", "content": current_message})

        return context_payload
