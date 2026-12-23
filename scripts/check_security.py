"""Kiểm tra bảo mật repo, file .env/.env.example và kích thước dữ liệu GeoJSON.

Chỉ dùng thư viện chuẩn của Python.
Cách dùng:
    python scripts/check_security.py
"""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parents[1]

REQUIRED_ENV_VARS = {
    "backend/.env.example": {
        "required": (
            "WEMAP_API_KEY",
            "WEMAP_API_URL",
            "CORS_ORIGINS",
            "DATA_DIR",
            "GZIP_MIN_SIZE",
            "CACHE_MAX_AGE",
        ),
        "must_be_empty": ("WEMAP_API_KEY",),
    },
    "frontend/.env.example": {
        "required": (
            "VITE_WEMAP_TOKEN",
            "VITE_API_BASE_URL",
            "VITE_MAP_CENTER",
            "VITE_MAP_ZOOM",
        ),
        "must_be_empty": ("VITE_WEMAP_TOKEN",),
    },
}

SKIP_SUFFIXES = {
    ".geojson",
    ".pdf",
    ".xlsx",
    ".xls",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".ico",
    ".zip",
}

SECRET_PATTERNS = (
    ("Non-empty VITE_WEMAP_TOKEN", re.compile(r"^\s*VITE_WEMAP_TOKEN\s*=\s*['\"]?([^\s'\"#]+)", re.M)),
    ("Non-empty WEMAP_API_KEY", re.compile(r"^\s*WEMAP_API_KEY\s*=\s*['\"]?([^\s'\"#]+)", re.M)),
    ("JWT token", re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")),
    ("GitHub PAT (ghp_)", re.compile(r"\bghp_[A-Za-z0-9]{20,}\b")),
    ("GitHub PAT (github_pat_)", re.compile(r"\bgithub_pat_[A-Za-z0-9_]{20,}\b")),
)


def run_git(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=REPO_ROOT,
        text=True,
        encoding="utf-8",
        capture_output=True,
    )


def parse_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, value = stripped.split("=", 1)
        values[key.strip()] = value.strip()
    return values


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    print("=== Kiểm tra bảo mật & kích thước dữ liệu ===")

    # 1. Không có file .env bị track trong Git
    ls_res = run_git("ls-files")
    if ls_res.returncode != 0:
        print(f"[LỖI] Không chạy được git ls-files: {ls_res.stderr.strip()}")
        return 1
    tracked = [line.strip() for line in ls_res.stdout.splitlines() if line.strip()]
    bad_env = [
        f for f in tracked
        if (Path(f).name == ".env" or Path(f).name.endswith(".env"))
        and not Path(f).name.endswith(".env.example")
    ]
    if bad_env:
        errors.append(f"Phát hiện file .env đang bị track trong Git: {bad_env}")
    else:
        print("[OK] 1/5 Không có file .env thật nào bị track trong Git.")

    # 2. Xác nhận .gitignore chặn đúng 3 file .env
    for rel in ("backend/.env", "frontend/.env", "scripts/.env"):
        ig_res = run_git("check-ignore", "-q", rel)
        if ig_res.returncode != 0:
            errors.append(f".gitignore CHƯA chặn {rel}")
    if not any(".gitignore CHƯA chặn" in e for e in errors):
        print("[OK] 2/5 .gitignore chặn đủ backend/.env, frontend/.env, scripts/.env.")

    # 3. Kiểm tra .env.example đầy đủ biến và không chứa secret
    for rel, spec in REQUIRED_ENV_VARS.items():
        path = REPO_ROOT / rel
        if not path.is_file():
            errors.append(f"Thiếu file mẫu {rel}")
            continue
        env_map = parse_env_file(path)
        for key in spec["required"]:
            if key not in env_map:
                errors.append(f"{rel} thiếu biến '{key}'")
        for key in spec["must_be_empty"]:
            if env_map.get(key, ""):
                errors.append(f"{rel} chứa giá trị không rỗng cho secret '{key}'")
    if not any(".env.example" in e for e in errors):
        print("[OK] 3/5 backend/.env.example và frontend/.env.example đủ biến, không chứa secret.")

    # 4. Quét mẫu secret trong các file text đang được track
    scan_hits = 0
    for rel in tracked:
        path = REPO_ROOT / rel
        if not path.is_file() or path.suffix.lower() in SKIP_SUFFIXES:
            continue
        try:
            text = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for label, pattern in SECRET_PATTERNS:
            for match in pattern.finditer(text):
                snippet = match.group(1) if match.groups() else match.group(0)
                if label.startswith("Non-empty") and (
                    snippet.startswith("<") or snippet in ("...", "your_token_here", "xxx")
                ):
                    continue
                errors.append(f"Phát hiện mẫu nhạy cảm ({label}) tại {rel}")
                scan_hits += 1
    if scan_hits == 0:
        print("[OK] 4/5 Không phát hiện mẫu token/API key/JWT/PAT trong file đã track.")

    # 5. Kiểm tra kích thước data/processed/*.geojson
    processed_dir = REPO_ROOT / "data" / "processed"
    print("[INFO] 5/5 Kích thước data/processed/*.geojson:")
    for geojson in sorted(processed_dir.glob("*.geojson")):
        size_mb = geojson.stat().st_size / (1024 * 1024)
        status = "OK"
        if size_mb > 30:
            status = "LỖI (>30 MB)"
            errors.append(f"{geojson.name} vượt ngưỡng 30 MB ({size_mb:.2f} MiB)")
        elif size_mb > 10:
            status = "CẢNH BÁO (>10 MB)"
            warnings.append(f"{geojson.name} nặng {size_mb:.2f} MiB (>10 MB) — nên dùng GZip/cache hoặc simplify")
        print(f"    - {geojson.name}: {size_mb:.2f} MiB [{status}]")

    for w in warnings:
        print(f"[CẢNH BÁO] {w}")
    for e in errors:
        print(f"[LỖI] {e}")

    print(f"Kết quả: {len(errors)} lỗi, {len(warnings)} cảnh báo.")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
