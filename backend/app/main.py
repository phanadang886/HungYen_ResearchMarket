"""Backend tối giản cho dự án Market Research.

Nhiệm vụ:
- GET /api/health  -> kiểm tra server sống.
- GET /api/layers  -> trả nội dung data/processed/layers.json cho frontend.
- /data/*          -> phục vụ các file GeoJSON trong thư mục dữ liệu.

Chạy từ thư mục backend/:
    uvicorn app.main:app --reload --port 8000
"""

import json
import mimetypes
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

mimetypes.add_type("application/geo+json", ".geojson")

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")


def resolve_data_dir() -> Path:
    raw = os.getenv("DATA_DIR", "data/processed").strip() or "data/processed"
    path = Path(raw)
    return path if path.is_absolute() else (REPO_ROOT / path)


DATA_DIR = resolve_data_dir()
DATA_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_PATH = DATA_DIR / "layers.json"

app = FastAPI(title="Market Research API", version="0.1.0")

origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/layers")
def layers() -> dict:
    if not MANIFEST_PATH.exists():
        return {"province": None, "updatedAt": None, "complete": False, "layers": []}
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


app.mount("/data", StaticFiles(directory=str(DATA_DIR)), name="data")