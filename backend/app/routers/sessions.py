from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db import get_db
from app.models import ChatSession, ChatMessage, Document
from app.schemas import (
    ChatSessionResponse,
    ChatSessionDetailResponse,
    ChatSessionCreate,
    ChatSessionUpdate,
)

router = APIRouter(prefix="/api/sessions", tags=["Sessions"])


@router.get("", response_model=List[ChatSessionResponse])
def list_sessions(db: Session = Depends(get_db)):
    """List all chat sessions ordered by most recently updated."""
    sessions = (
        db.query(ChatSession)
        .order_by(ChatSession.updated_at.desc())
        .all()
    )

    results = []
    for s in sessions:
        msg_count = db.query(func.count(ChatMessage.id)).filter(ChatMessage.session_id == s.id).scalar() or 0
        doc_count = db.query(func.count(Document.id)).filter(Document.session_id == s.id).scalar() or 0
        results.append(
            ChatSessionResponse(
                id=s.id,
                title=s.title,
                summary=s.summary,
                created_at=s.created_at,
                updated_at=s.updated_at,
                message_count=msg_count,
                document_count=doc_count,
            )
        )
    return results


@router.post("", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED)
def create_session(session_data: ChatSessionCreate = None, db: Session = Depends(get_db)):
    """Explicitly create a new chat session."""
    title = session_data.title if session_data and session_data.title else "New Chat"
    new_session = ChatSession(title=title)
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return ChatSessionResponse(
        id=new_session.id,
        title=new_session.title,
        summary=new_session.summary,
        created_at=new_session.created_at,
        updated_at=new_session.updated_at,
        message_count=0,
        document_count=0,
    )


@router.get("/{session_id}", response_model=ChatSessionDetailResponse)
def get_session(session_id: str, db: Session = Depends(get_db)):
    """Retrieve full history, summary, and uploaded documents for a specific session."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Chat session '{session_id}' not found.",
        )
    return session


@router.patch("/{session_id}", response_model=ChatSessionResponse)
def update_session(session_id: str, update_data: ChatSessionUpdate, db: Session = Depends(get_db)):
    """Update session title."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Chat session '{session_id}' not found.",
        )
    session.title = update_data.title
    db.commit()
    db.refresh(session)

    msg_count = db.query(func.count(ChatMessage.id)).filter(ChatMessage.session_id == session.id).scalar() or 0
    doc_count = db.query(func.count(Document.id)).filter(Document.session_id == session.id).scalar() or 0

    return ChatSessionResponse(
        id=session.id,
        title=session.title,
        summary=session.summary,
        created_at=session.created_at,
        updated_at=session.updated_at,
        message_count=msg_count,
        document_count=doc_count,
    )


@router.delete("/{session_id}", status_code=status.HTTP_200_OK)
def delete_session(session_id: str, db: Session = Depends(get_db)):
    """Delete a chat session and cascade-delete all its messages and documents."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Chat session '{session_id}' not found.",
        )
    db.delete(session)
    db.commit()
    return {"message": f"Session '{session_id}' deleted successfully.", "id": session_id}
