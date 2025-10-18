from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import upload, run_workflow
from app.db import init_db
from dotenv import load_dotenv

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

load_dotenv(override=True)
init_db()

app.include_router(upload.router, prefix="/api")
app.include_router(run_workflow.router, prefix="/api")
