"""Backend tối giản cho dự án Market Research.

Nhiệm vụ:
- GET /api/health  -> kiểm tra server sống.
- GET /api/layers  -> trả nội dung <DATA_DIR>/layers.json cho frontend.
- /data/*          -> phục vụ các file GeoJSON kèm Cache-Control và nén GZip.

Chạy từ thư mục backend/:
    uvicorn app.main:app --reload --port 8000
"""

import json
import mimetypes
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from starlette.responses import Response
from starlette.types import Scope

from app.ai_advisor import MarketAdvisor

mimetypes.add_type("application/geo+json", ".geojson")

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env", override=False)

EMPTY_MANIFEST = {"province": None, "updatedAt": None, "complete": False, "layers": []}


def resolve_data_dir() -> Path:
    raw = os.getenv("DATA_DIR", "data/processed").strip() or "data/processed"
    path = Path(raw)
    return path if path.is_absolute() else (REPO_ROOT / path)


def parse_int_env(name: str, default: int, minimum: int = 0) -> int:
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        value = int(raw)
    except ValueError:
        return default
    return max(minimum, value)


class CachedStaticFiles(StaticFiles):
    """StaticFiles gắn Cache-Control cho phản hồi HTTP 200."""

    def __init__(self, *args, cache_max_age: int = 300, **kwargs) -> None:
        super().__init__(*args, **kwargs)
        self.cache_max_age = cache_max_age

    async def get_response(self, path: str, scope: Scope) -> Response:
        response = await super().get_response(path, scope)
        if response.status_code == 200:
            if self.cache_max_age > 0:
                response.headers["Cache-Control"] = f"public, max-age={self.cache_max_age}"
            else:
                response.headers["Cache-Control"] = "no-cache"
        return response


class AdviceRequest(BaseModel):
    question: str
    context: dict | None = None


class StrategyRequest(BaseModel):
    preset: str = "retail"
    targetSector: str | None = None
    talentFocus: bool = False
    context: dict | None = None


class ChatRequest(BaseModel):
    message: str
    history: list[dict] | None = None
    context: dict | None = None


def create_app(data_dir: Path | None = None) -> FastAPI:
    resolved_dir = data_dir if data_dir is not None else resolve_data_dir()
    resolved_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = resolved_dir / "layers.json"
    advisor = MarketAdvisor(resolved_dir)

    gzip_min_size = parse_int_env("GZIP_MIN_SIZE", 1024, minimum=0)
    cache_max_age = parse_int_env("CACHE_MAX_AGE", 300, minimum=0)

    raw_cors = os.getenv("CORS_ORIGINS", "").strip()
    if not raw_cors:
        raw_cors = (
            "http://localhost:5173,http://127.0.0.1:5173,"
            "http://localhost:4173,http://127.0.0.1:4173"
        )
    origins = [origin.strip() for origin in raw_cors.split(",") if origin.strip()]

    application = FastAPI(title="Market Research API", version="0.2.0")

    # Starlette áp dụng middleware theo thứ tự LIFO:
    # đăng ký GZipMiddleware TRƯỚC, CORSMiddleware SAU để CORS luôn ở lớp ngoài cùng.
    application.add_middleware(GZipMiddleware, minimum_size=gzip_min_size)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/api/health")
    def health() -> dict:
        return {"status": "ok"}

    @application.get("/api/layers")
    def layers() -> dict:
        if not manifest_path.exists():
            return dict(EMPTY_MANIFEST)
        try:
            data = json.loads(manifest_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError, UnicodeDecodeError):
            return dict(EMPTY_MANIFEST)
        if not isinstance(data, dict):
            return dict(EMPTY_MANIFEST)
        return data

    @application.post("/api/ai/advise")
    def ai_advise(req: AdviceRequest) -> dict:
        question = (req.question or "").strip()
        if not question:
            raise HTTPException(status_code=400, detail="Vui lòng nhập câu hỏi.")
        if len(question) > 500:
            raise HTTPException(status_code=400, detail="Câu hỏi quá dài (tối đa 500 ký tự).")
        return advisor.advise(question, req.context)

    @application.post("/api/ai/strategy")
    def ai_strategy(req: StrategyRequest) -> dict:
        return advisor.strategy(req.preset, req.targetSector, req.talentFocus, req.context)

    @application.post("/api/ai/chat")
    def ai_chat(req: ChatRequest) -> dict:
        message = (req.message or "").strip()
        if not message:
            raise HTTPException(status_code=400, detail="Vui lòng nhập nội dung câu hỏi.")
        if len(message) > 600:
            raise HTTPException(status_code=400, detail="Câu hỏi quá dài (tối đa 600 ký tự).")
        return advisor.chat(message, req.history, req.context)

    application.mount(
        "/data",
        CachedStaticFiles(directory=str(resolved_dir), cache_max_age=cache_max_age),
        name="data",
    )
    return application


DATA_DIR = resolve_data_dir()
MANIFEST_PATH = DATA_DIR / "layers.json"
app = create_app(DATA_DIR)
