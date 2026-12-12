from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Document, ChatSession
from app.schemas import DocumentResponse
from app.services.document_parser import parse_uploaded_file, DocumentParsingError

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.get("", response_model=List[DocumentResponse])
def list_all_documents(db: Session = Depends(get_db)):
    """Retrieve all uploaded documents across all chat sessions, newest first."""
    return (
        db.query(Document)
        .order_by(Document.created_at.desc())
        .all()
    )


@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    session_id: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Upload and parse any document (PDF, DOCX, TXT, MD, CSV, JSON) for a chat session.
    Extracts readable text and associates it with the session context.
    """
    # Verify session exists, or create if not present
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        session = ChatSession(id=session_id, title=f"Doc: {file.filename[:30]}")
        db.add(session)
        db.commit()

    # Read file content safely (limit 25MB)
    max_bytes = 25 * 1024 * 1024
    content = await file.read()
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds maximum allowed limit (25MB).",
        )

    try:
        file_type, extracted_text = parse_uploaded_file(file.filename, content)
    except DocumentParsingError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Unexpected parsing error: {str(e)}")

    doc = Document(
        session_id=session_id,
        filename=file.filename,
        file_type=file_type,
        file_size=len(content),
        extracted_text=extracted_text,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return doc


@router.get("/{session_id}", response_model=List[DocumentResponse])
def get_session_documents(session_id: str, db: Session = Depends(get_db)):
    """Retrieve all uploaded documents for a chat session."""
    return (
        db.query(Document)
        .filter(Document.session_id == session_id)
        .order_by(Document.created_at.asc())
        .all()
    )


@router.delete("/{document_id}", status_code=status.HTTP_200_OK)
def delete_document(document_id: str, db: Session = Depends(get_db)):
    """Delete an attached document."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{document_id}' not found.",
        )
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully.", "id": document_id}
