import io
from typing import Tuple
from pypdf import PdfReader
from docx import Document as DocxDocument


class DocumentParsingError(Exception):
    pass


def parse_uploaded_file(filename: str, content_bytes: bytes) -> Tuple[str, str]:
    """
    Parses uploaded file bytes according to file extension.
    Returns:
        (file_type, extracted_text)
    """
    lower_name = filename.lower()
    extracted_text = ""
    file_type = "unknown"

    try:
        if lower_name.endswith(".pdf"):
            file_type = "pdf"
            pdf_file = io.BytesIO(content_bytes)
            reader = PdfReader(pdf_file)
            pages_text = []
            for i, page in enumerate(reader.pages):
                text = page.extract_text()
                if text:
                    pages_text.append(f"--- Page {i + 1} ---\n{text.strip()}")
            extracted_text = "\n\n".join(pages_text)

        elif lower_name.endswith(".docx"):
            file_type = "docx"
            docx_file = io.BytesIO(content_bytes)
            doc = DocxDocument(docx_file)
            paras = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                    if row_text:
                        paras.append(row_text)
            extracted_text = "\n".join(paras)

        elif lower_name.endswith((".txt", ".md", ".markdown", ".csv", ".json", ".log", ".yaml", ".yml")):
            file_type = lower_name.rsplit(".", 1)[-1]
            try:
                extracted_text = content_bytes.decode("utf-8")
            except UnicodeDecodeError:
                extracted_text = content_bytes.decode("latin-1", errors="replace")

        else:
            # Fallback attempt decoding as text
            file_type = "txt"
            extracted_text = content_bytes.decode("utf-8", errors="replace")

        cleaned = extracted_text.strip()
        if not cleaned:
            raise DocumentParsingError("No readable text could be extracted from this document.")

        return file_type, cleaned

    except Exception as e:
        if isinstance(e, DocumentParsingError):
            raise
        raise DocumentParsingError(f"Failed to parse document '{filename}': {str(e)}")
