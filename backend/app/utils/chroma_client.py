import os
import chromadb
from chromadb.config import Settings
from dotenv import load_dotenv

load_dotenv(override=True)

def _make_client():
    persist_dir = os.getenv("CHROMA_DIR")
    if persist_dir:
        os.makedirs(persist_dir, exist_ok=True)
        return chromadb.PersistentClient(path=persist_dir, settings=Settings(anonymized_telemetry=False))
    return chromadb.EphemeralClient(settings=Settings(anonymized_telemetry=False))


client = _make_client()
collection = client.get_or_create_collection(name="docs")


def add_docs(ids, texts, metadatas, embeddings):
    collection.add(ids=ids, documents=texts, metadatas=metadatas, embeddings=embeddings)


def query_similar(query_embedding, k=3):
    return collection.query(query_embeddings=[query_embedding], n_results=k, include=["documents", "metadatas", "distances"])

