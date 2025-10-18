from fastapi import APIRouter, UploadFile, File
from dotenv import load_dotenv
from openai import OpenAI
from app.utils.extract import extract_text_from_pdf_bytes
from app.utils import chroma_client
from app.db import get_session, Document, Chunk
import os
import uuid

router = APIRouter()


def chunk_text(text: str, chunk_size: int = 800):
    chunks = []
    for i in range(0, len(text), chunk_size):
        chunks.append(text[i : i + chunk_size])
    return chunks


@router.post("/upload_doc")
async def upload_doc(file: UploadFile = File(...)):
    load_dotenv(override=True)
    base_url = os.getenv("OPENAI_BASE_URL")
    embed_model = os.getenv("OPENAI_MODEL_EMBED", "text-embedding-3-small")
    client = OpenAI(base_url=base_url) if base_url else OpenAI()
    contents = await file.read()
    text = extract_text_from_pdf_bytes(contents)
    chunks = chunk_text(text)

    embeddings = []
    for ch in chunks:
        resp = client.embeddings.create(model=embed_model, input=ch)
        embeddings.append(resp.data[0].embedding)

    ids = [str(uuid.uuid4()) for _ in range(len(chunks))]
    metadatas = [{"source": file.filename, "chunk_index": i} for i in range(len(chunks))]

    chroma_client.add_docs(ids, chunks, metadatas, embeddings)

    # Persist metadata if DATABASE_URL is configured
    saved = False
    try:
        sess = get_session()
        doc_id = str(uuid.uuid4())
        doc = Document(id=doc_id, filename=file.filename, source="upload")
        sess.add(doc)
        for i, text in enumerate(chunks):
            sess.add(Chunk(id=str(uuid.uuid4()), document_id=doc_id, index=i, text=text))
        sess.commit()
        saved = True
    except Exception:
        # DB not configured or failed; ignore silently for MVP
        saved = False

    return {"status": "ok", "chunks": len(chunks), "db_saved": saved}


@router.get("/_debug_chroma")
async def debug_chroma():
    try:
        count = chroma_client.collection.count()
        sample = chroma_client.collection.get(limit=3, include=["documents", "metadatas"])  # type: ignore
        docs = sample.get("documents") or []
        # handle both list and list-of-lists
        if docs and isinstance(docs[0], list):
            docs = docs[0]
        docs_preview = [d[:160] for d in docs]
        return {"count": count, "docs_preview": docs_preview}
    except Exception as e:
        return {"error": str(e)}


@router.get("/_debug_query")
async def debug_query(q: str, k: int = 3):
    try:
        load_dotenv(override=True)
        base_url = os.getenv("OPENAI_BASE_URL")
        embed_model = os.getenv("OPENAI_MODEL_EMBED", "text-embedding-3-small")
        client = OpenAI(base_url=base_url) if base_url else OpenAI()
        emb = client.embeddings.create(model=embed_model, input=q).data[0].embedding
        res = chroma_client.query_similar(emb, k=k)
        return {"documents": res.get("documents"), "distances": res.get("distances")}
    except Exception as e:
        return {"error": str(e)}


@router.post("/_debug_reset_chroma")
async def reset_chroma():
    try:
        name = chroma_client.collection.name  # type: ignore
        chroma_client.client.delete_collection(name)  # type: ignore
        chroma_client.collection = chroma_client.client.get_or_create_collection(name=name)  # type: ignore
        return {"status": "reset", "collection": name}
    except Exception as e:
        return {"error": str(e)}
