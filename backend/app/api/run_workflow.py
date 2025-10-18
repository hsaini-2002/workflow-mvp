from fastapi import APIRouter
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI
from app.utils import chroma_client
from typing import Optional, Dict, Any
import os
import requests

 

router = APIRouter()


class RunRequest(BaseModel):
    query: str
    use_kb: bool = True
    top_k: int = 3
    workflow: Optional[Dict[str, Any]] = None


@router.post("/run")
async def run_workflow(req: RunRequest):
    load_dotenv(override=True)
    base_url = os.getenv("OPENAI_BASE_URL")
    client = OpenAI(base_url=base_url) if base_url else OpenAI()
    query = req.query
    context_texts = []
    debug_info = {}

    # If a workflow is provided, execute it; otherwise use flag-based path
    if req.workflow:
        debug_info["mode"] = "workflow"
        try:
            wf = req.workflow or {}
            nodes = { n.get("id"): n for n in (wf.get("nodes") or []) }
            edges = wf.get("edges") or []

            # helpers
            def ntype(nid: str) -> str:
                return (nodes.get(nid) or {}).get("type") or ""

            # find start and end
            start_ids = [nid for nid, n in nodes.items() if (n or {}).get("type") == "User Query"]
            end_ids = [nid for nid, n in nodes.items() if (n or {}).get("type") == "Output"]
            if not start_ids or not end_ids:
                debug_info["wf_error"] = "workflow missing User Query or Output"
            else:
                start = start_ids[0]
                target = end_ids[0]

                # DFS to find a path
                adj = {}
                for e in edges:
                    s = e.get("source"); t = e.get("target")
                    if not s or not t: continue
                    adj.setdefault(s, []).append(t)

                path = []
                seen = set()
                def dfs(u):
                    if u in seen: return False
                    seen.add(u)
                    path.append(u)
                    if u == target: return True
                    for v in adj.get(u, []):
                        if dfs(v): return True
                    path.pop()
                    return False
                dfs(start)
                debug_info["wf_path"] = [ (nodes.get(i) or {}).get("type") for i in path ]

                # execute minimal semantics
                for nid in path:
                    t = ntype(nid)
                    conf = (nodes.get(nid) or {}).get("config") or {}
                    if t == "Knowledge Base":
                        try:
                            embed_model = (conf.get("embed_model") or os.getenv("OPENAI_MODEL_EMBED") or "text-embedding-3-small")
                            k = int(conf.get("top_k") or req.top_k or 3)
                            emb = client.embeddings.create(model=embed_model, input=query).data[0].embedding
                            res = chroma_client.query_similar(emb, k=k)
                            docs = res.get("documents") or []
                            if docs:
                                context_texts = docs[0]
                            debug_info["kb_query_docs"] = len(context_texts)
                        except Exception as e:
                            debug_info["kb_error"] = str(e)
                    elif "LLM" in t:
                        # optional web context via SerpAPI
                        if (conf.get("use_web") and os.getenv("SERPAPI_KEY")):
                            try:
                                serp_key = os.getenv("SERPAPI_KEY")
                                r = requests.get("https://serpapi.com/search.json", params={"q": query, "api_key": serp_key, "num": 5, "engine": "google"}, timeout=12)
                                if r.ok:
                                    data = r.json()
                                    snippets = []
                                    for item in (data.get("organic_results") or [])[:5]:
                                        title = item.get("title") or ""
                                        desc = item.get("snippet") or ""
                                        snippets.append(f"{title}: {desc}")
                                    if snippets:
                                        context_texts.extend(snippets)
                                    debug_info["web_snippets"] = len(snippets)
                            except Exception as e:
                                debug_info["web_error"] = str(e)
                # proceed to chat below using accumulated context_texts
        except Exception as e:
            debug_info["wf_parse_error"] = str(e)
    elif req.use_kb:
        try:
            embed_model = os.getenv("OPENAI_MODEL_EMBED", "text-embedding-3-small")
            emb = client.embeddings.create(model=embed_model, input=query).data[0].embedding
            res = chroma_client.query_similar(emb, k=req.top_k)
            docs = res.get("documents") or []
            if docs:
                context_texts = docs[0]
            debug_info["kb_query_docs"] = len(context_texts)
        except Exception as e:
            # Fallback: continue without KB if embeddings fail
            debug_info["kb_error"] = str(e)
            context_texts = []

        # Secondary fallback: if retrieval returned nothing, take a small sample
        if not context_texts:
            try:
                sample = chroma_client.collection.get(limit=max(1, req.top_k), include=["documents"])  # type: ignore
                docs2 = sample.get("documents") or []
                if docs2:
                    if isinstance(docs2[0], list):
                        docs2 = docs2[0]
                    context_texts = docs2
                    debug_info["kb_fallback_docs"] = len(context_texts)
            except Exception as e:
                debug_info["kb_fallback_error"] = str(e)

        # Prioritize docs that contain words from the query
        if context_texts:
            q_words = [w.strip('.,!?"\'()').lower() for w in query.split() if len(w) > 2]
            def score_doc(d: str):
                dl = d.lower()
                return sum(1 for w in q_words if w in dl)
            context_texts = sorted(context_texts, key=score_doc, reverse=True)

    prompt = (
        "You are an assistant. Use the context below to answer.\n\n"
        "Context:\n" + ("\n\n---\n\n".join(context_texts) if context_texts else "(no context)") +
        f"\n\nUser Query: {query}\n\nAnswer:"
    )

    try:
        chat_model = None
        # Workflow may specify a model on LLM node
        if req.workflow:
            try:
                for n in (req.workflow.get("nodes") or []):
                    if (n.get("type") or "").find("LLM") != -1:
                        model_cfg = (n.get("config") or {}).get("model")
                        if model_cfg: chat_model = model_cfg
                        break
            except Exception:
                pass
        if not chat_model:
            chat_model = os.getenv("OPENAI_MODEL_CHAT", "gpt-4o-mini")
        completion = client.chat.completions.create(
            model=chat_model,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=512,
        )
        answer = completion.choices[0].message.content
        return {"answer": answer, "context_count": len(context_texts), "debug": debug_info}
    except Exception as e:
        fallback = (
            f"[LLM unavailable: {type(e).__name__}] Using fallback response.\n\n"
            f"Query: {query}\n\n"
            + ("Context (first doc):\n" + context_texts[0] if context_texts else "No context available.")
        )
        debug_info["chat_error"] = str(e)
        return {"answer": fallback, "context_count": len(context_texts), "error": True, "debug": debug_info}


