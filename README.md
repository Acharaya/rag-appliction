# RAG — Context-Aware Document Intelligence

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.11+" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Docker_Compose-ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose" />
</p>

**Chat with your documents — grounded, streamed, and private by choice.**

RAG is a full-stack Retrieval-Augmented Generation chatbot for document intelligence. Upload PDFs, Word files, spreadsheets, JSON, or plain text, then ask questions and receive answers grounded in the source material, streamed token by token. It works with cloud models from OpenAI or fully offline models served by a local Ollama instance.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Local Models with Ollama](#local-models-with-ollama)
- [Testing](#testing)
- [Security & Privacy](#security--privacy)
- [Troubleshooting](#troubleshooting)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## Overview

RAG turns a chat window into a document knowledge base. Each conversation keeps its own history and attached documents; uploaded text is extracted, chunked, and injected into the model prompt so answers stay anchored to the source material.

Key design choices:

- **Grounded answers**: document excerpts are selected based on the current question rather than dumping entire files into the prompt.
- **Cloud or local**: switch between OpenAI models and Ollama at any time from the UI.
- **Built-in memory**: a sliding context window plus a rolling summary keeps long conversations coherent without exceeding model limits.
- **Optional accounts**: create an account for a persistent identity, or continue as a guest.

---

## Features

### Real-time chat
- Token-by-token responses via Server-Sent Events (SSE).
- Markdown rendering with support for tables and code blocks.
- One-click **Stop generating** through `AbortController`.
- Automatic session titles generated from the first message.

### Document intelligence
- Ingestion for **PDF, DOCX, TXT, Markdown, CSV, and JSON** files (up to 25 MB per upload).
- Query-aware chunk selection: long documents are split into ~1,000-character chunks and the most relevant passages are included in the prompt.
- Provider-aware document budgets (15,000 characters for OpenAI, 6,000 for Ollama) to keep prompts efficient.
- A Documents library for browsing and deleting uploads.

### Memory & context management
- Sliding window of the most recent 10 messages.
- Rolling summary of older messages once the history passes 14 messages.
- Summaries are persisted per session in SQLite and reused on later turns.

### Model flexibility
- OpenAI: `gpt-4o`, `gpt-4o-mini`, `gpt-4-turbo`.
- Ollama: dynamically discovers installed models via `/api/tags` and reports online/offline status.

### Accounts & interface
- Email/password signup and login with PBKDF2-HMAC-SHA256 password hashing.
- HMAC-SHA256 signed bearer tokens (7-day expiry by default).
- Guest mode that skips account creation.
- Responsive layout with light and dark themes.

### Engineering
- Typed request/response schemas with Pydantic v2.
- SQLAlchemy 2 ORM with SQLite persistence.
- Rate limiting on the chat endpoint via SlowAPI.
- Pytest suite covering auth, streaming, uploads, memory, and summarization.
- Docker Compose setup for one-command startup.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, `react-markdown` + `remark-gfm`, `lucide-react` |
| Backend | FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2, SQLite |
| LLM providers | OpenAI Chat Completions API, Ollama |
| Document parsing | `pypdf`, `python-docx`, built-in text/CSV/JSON handlers |
| Security | PBKDF2-HMAC-SHA256, HMAC-SHA256 bearer tokens, SlowAPI rate limiting, CORS allow-list |
| Testing & tooling | Pytest, Docker, Docker Compose |

---

## Architecture

```text
┌──────────────────────────────────────────────────────────────┐
│                     Next.js 14 Frontend                      │
│  Landing · Login / Signup / Guest · Chat workspace           │
│  Streaming UI · Model selector · Documents library           │
└──────────────────────────────┬───────────────────────────────┘
                               │ REST + Server-Sent Events
                               ▼
┌──────────────────────────────────────────────────────────────┐
│                       FastAPI Backend                        │
│                                                              │
│  Routers    /api/auth · /api/chat · /api/sessions            │
│             /api/documents · /api/models · /api/health       │
│                                                              │
│  Services   MemoryService · DocumentParser · Auth            │
│  Providers  OpenAIProvider | OllamaProvider                  │
└───────────────┬──────────────────────────────┬───────────────┘
                │                              │
                ▼                              ▼
      ┌──────────────────┐          ┌──────────────────────────┐
      │    SQLite DB     │          │      LLM endpoints       │
      │  users           │          │  OpenAI API (cloud)      │
      │  sessions        │          │  Ollama (localhost:11434)│
      │  messages        │          └──────────────────────────┘
      │  documents       │
      └──────────────────┘
```

---

## Project Structure

```text
rag-appliction/
├── backend/
│   ├── app/
│   │   ├── routers/            # API endpoints (auth, chat, sessions, documents, models)
│   │   ├── services/
│   │   │   └── providers/      # OpenAI and Ollama provider implementations
│   │   ├── config.py           # Pydantic settings & system prompt loading
│   │   ├── db.py               # SQLAlchemy engine and session factory
│   │   ├── models.py           # ORM models (users, sessions, messages, documents)
│   │   ├── schemas.py          # Pydantic v2 request/response schemas
│   │   ├── rate_limit.py       # SlowAPI limiter
│   │   └── main.py             # FastAPI application entry point
│   ├── prompts/                # System prompt templates
│   ├── tests/                  # Pytest suite (auth, chat, memory)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── app/                    # Next.js App Router (landing, chat, login, signup)
│   ├── components/             # Sidebar, ChatWindow, ChatInput, DocumentsView, ...
│   ├── lib/                    # API client, auth storage, shared types
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Getting Started

### Prerequisites

| Requirement | Notes |
| --- | --- |
| [Docker](https://www.docker.com/) + Docker Compose | Recommended path. |
| Or Python 3.11+ and Node.js 20+ | For the manual development setup. |
| OpenAI API key | Optional. Required only for OpenAI models. |
| [Ollama](https://ollama.ai/) | Optional. Enables fully local, offline inference. |

### 1. Configure the environment

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set at minimum:

```env
OPENAI_API_KEY=sk-proj-your-key-here
SECRET_KEY=replace-with-a-long-random-string
```

If you only plan to use Ollama, `OPENAI_API_KEY` can stay empty.

### 2. Run with Docker (recommended)

```bash
docker compose up --build
```

| Service | URL |
| --- | --- |
| Frontend UI | http://localhost:3000 |
| API documentation | http://localhost:8000/docs |
| Health check | http://localhost:8000/api/health |

The backend container reaches a host-installed Ollama through `host.docker.internal:11434`.

### 3. Manual development setup

**Backend**

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

The frontend falls back to `http://localhost:8000` for the API. To point it elsewhere, create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

The backend reads configuration from `backend/.env` or the repository root `.env`.

---

## Environment Variables

| Variable | Default | Used by | Description |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | — | Backend | OpenAI API key. Required for OpenAI models. |
| `OPENAI_MODEL` | `gpt-4o` | Backend | Default OpenAI model identifier. |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Backend | Ollama server URL. |
| `DATABASE_URL` | `sqlite:///./chat.db` | Backend | SQLAlchemy database connection string. |
| `MAX_HISTORY_MESSAGES` | `10` | Backend | Number of recent messages kept in context. |
| `SUMMARIZATION_THRESHOLD` | `14` | Backend | Message count that triggers rolling summarization. |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Backend | Comma-separated list of allowed origins. |
| `RATE_LIMIT_PER_MINUTE` | `60` | Backend | Per-client limit for the chat endpoint. |
| `SECRET_KEY` | dev placeholder | Backend | HMAC key used to sign auth tokens. Change in production. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` | Backend | Token lifetime in minutes (7 days). |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Frontend | API base URL used by the browser. |

---

## API Reference

Base URL: `http://localhost:8000` · Interactive docs: `/docs`

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create an account and receive a bearer token. |
| `POST` | `/api/auth/login` | Exchange email and password for a bearer token. |
| `GET` | `/api/auth/me` | Return the current user profile. Requires `Authorization: Bearer <token>`. |

### Chat

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/chat` | Stream an assistant reply as Server-Sent Events. |

Request body:

```json
{
  "session_id": "chat-session-id",
  "message": "Summarize the key risks in this contract.",
  "provider": "openai",
  "model": "gpt-4o"
}
```

SSE payloads:

```text
data: {"token": "The"}
data: {"token": " document"}
...
data: {"done": true, "session_id": "chat-session-id"}
```

Errors are delivered in-band as `data: {"error": "...", "done": true}`.

Quick test with `curl`:

```bash
curl -N -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d "{\"session_id\":\"demo\",\"message\":\"Hello!\",\"provider\":\"ollama\",\"model\":\"llama3\"}"
```

### Sessions

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/sessions` | List all chat sessions. |
| `POST` | `/api/sessions` | Create a session (`{"title": "New Chat"}`). |
| `GET` | `/api/sessions/{session_id}` | Get session details with messages and documents. |
| `PATCH` | `/api/sessions/{session_id}` | Rename a session. |
| `DELETE` | `/api/sessions/{session_id}` | Delete a session and its related data. |

### Documents

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/documents` | List all uploaded documents. |
| `POST` | `/api/documents/upload` | Upload a document (`multipart/form-data`: `session_id` + `file`). |
| `GET` | `/api/documents/{session_id}` | List documents attached to a session. |
| `DELETE` | `/api/documents/{document_id}` | Delete a document. |

### Models & health

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/models` | List available OpenAI and Ollama models with availability flags. |
| `GET` | `/api/health` | Report API, OpenAI, and Ollama status. |

---

## Local Models with Ollama

Run the entire stack without sending data to a third party:

1. Install [Ollama](https://ollama.ai/).
2. Start the service:

   ```bash
   ollama serve
   ```

3. Pull a model:

   ```bash
   ollama pull llama3
   # or
   ollama pull mistral
   ```

4. Open the app, select **Ollama (Local)** in the model selector, and choose your model.

The `/api/models` endpoint inspects `/api/tags` on the Ollama server, so newly pulled models appear without restarting the backend.

---

## Testing

```bash
cd backend

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

python -m pytest tests -v
```

The suite (13 tests) covers:

- Signup → login → profile flow and token handling.
- Health check and model discovery.
- Session creation, renaming, and cascade deletion.
- SSE streaming with a stubbed provider.
- Request validation and `422` responses.
- Document upload and text extraction.
- Automatic title generation and context windowing.
- Rolling summarization on long histories.
- Query-aware document excerpt selection.

Tests use an in-memory SQLite database and dependency overrides, so they don't touch the development database.

---

## Security & Privacy

- `.env` files, local databases, virtual environments, and build artifacts are excluded from version control.
- Passwords are stored as salted PBKDF2-HMAC-SHA256 hashes (120,000 iterations).
- Auth tokens are signed with `SECRET_KEY` using HMAC-SHA256 and expire after a configurable interval.
- The chat endpoint is rate limited, and CORS origins are configurable through `CORS_ORIGINS`.
- With Ollama, prompts, documents, and responses never leave your machine.

Before deploying publicly, set a strong `SECRET_KEY`, restrict `CORS_ORIGINS`, and place the API behind HTTPS.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| "OpenAI isn't connected yet" | Missing API key | Set `OPENAI_API_KEY` in `.env` and restart the backend. |
| Ollama shows offline | Service not running or wrong URL | Run `ollama serve` and verify `OLLAMA_BASE_URL`. |
| Browser blocked by CORS | Origin not allow-listed | Add the frontend URL to `CORS_ORIGINS`. |
| Empty or stale data | Old SQLite file | Delete `chat.db` (or the Docker volume) and restart. |
| Upload rejected | File exceeds 25 MB or unsupported type | Use PDF, DOCX, TXT, MD, CSV, or JSON under the limit. |

---

## License

No license file is currently included. Add a `LICENSE` file before distributing or reusing this project publicly.

---

## Acknowledgements

Built with [FastAPI](https://fastapi.tiangolo.com/), [Next.js](https://nextjs.org/), [OpenAI](https://openai.com/), and [Ollama](https://ollama.ai/). Document parsing is powered by [pypdf](https://pypdf.readthedocs.io/) and [python-docx](https://python-docx.readthedocs.io/).
