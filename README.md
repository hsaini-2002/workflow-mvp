# workflow-mvp

Minimal multi-day MVP: FastAPI backend, React + React Flow frontend, PDF → text → embeddings → Chroma, retrieval + LLM chat.

## Prerequisites
- Python 3.9+ (virtualenv recommended)
- Node.js 18+
- OpenAI API key

## Project structure
```
workflow-mvp/
  backend/
    app/
      main.py
      api/
        upload.py
        run_workflow.py
      utils/
        extract.py
        chroma_client.py
    .env
    requirements.txt
    Dockerfile
  frontend/
    src/
      App.jsx
      components/
        LeftPanel.jsx
        Canvas.jsx
        ConfigPanel.jsx
        ChatModal.jsx
    Dockerfile
  docker-compose.yml
  README.md
```

## Backend (FastAPI)
Setup and run locally:
```bash
# from project root
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install --upgrade pip
python3 -m pip install -r backend/requirements.txt

# or install fresh if needed
# python3 -m pip install fastapi uvicorn python-multipart aiofiles python-dotenv pymupdf openai chromadb

# set env (recommended: edit backend/.env)
# backend/.env
# OPENAI_API_KEY=sk-...
# CHROMA_DIR=./chroma_collection

cd backend
uvicorn app.main:app --reload --port 8000
```
Open docs: http://localhost:8000/docs

### Upload a PDF (Day 2)
Use Postman or curl to upload a PDF and create embeddings:
```bash
curl -X POST "http://localhost:8000/api/upload_doc" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@/absolute/path/to/your.pdf"
```
Expected response: `{ "status": "ok", "chunks": <N> }`

### Run workflow (Day 3)
Simple retrieval + LLM call:
```bash
curl -X POST "http://localhost:8000/api/run" \
  -H "Content-Type: application/json" \
  -d '{"query":"What is this about?", "use_kb": true, "top_k": 3}'
```

Notes:
- Embedding model: `text-embedding-3-small`
- Chat model: `gpt-4o-mini` (change to a model available to your account if needed, e.g. `gpt-4o`)

## Frontend (Vite + React + React Flow)
```bash
cd frontend
npm install
# installs reactflow and axios already added
npm run dev
```
Open: http://localhost:5173

The app shows:
- `LeftPanel` buttons to add conceptual nodes (MVP placeholder)
- `Canvas` with React Flow canvas (empty initially)
- `ChatModal` on the right to query the backend

### End-to-end test
1. Upload at least one PDF via `POST /api/upload_doc`.
2. Open frontend and ask a question in the chat related to the PDF content.
3. You should get an answer that includes retrieved context.
4. Try with `use_kb: false` in the backend request (or temporarily change the payload in `ChatModal.jsx`) to see generic LLM behavior.

## Docker
Ensure your OpenAI key is exported in your shell before building/starting:
```bash
export OPENAI_API_KEY=sk-...
```
Build and run via docker-compose:
```bash
docker-compose up --build
```
Services:
- Backend: http://localhost:8000
- Frontend (served build): http://localhost:5173

## Troubleshooting
- If `gpt-4o-mini` is unavailable to your account, update `backend/app/api/run_workflow.py` to a model you have access to (e.g., `gpt-4o`).
- If Chroma import or runtime issues occur, set `CHROMA_DIR` in `backend/.env` or fall back to Ephemeral (default). You can also pin Chroma: `pip install chromadb==0.3.23`.
- On macOS you may see a `LibreSSL` warning from `urllib3`. It is a warning and generally safe to ignore for local dev.

## Security
- Never commit your real `OPENAI_API_KEY`. Keep it in `backend/.env` (gitignored) or export it in your shell.

## License
MVP for internal use.
