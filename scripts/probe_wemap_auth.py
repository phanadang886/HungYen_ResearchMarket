#!/usr/bin/env python3
"""One-request WeMap v2 auth/redirect probe. Does not write cache or GeoJSON."""
from __future__ import annotations
import csv
import json
import os
from pathlib import Path
import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = ROOT / "backend" / ".env"
CSV_FILE = ROOT / "data" / "raw" / "companies" / "companies.csv"
PROVINCE_FILE = ROOT / "data" / "processed" / "province.geojson"
DEFAULT_URL = "https://apis.wemap.asia/v2/geocode-2/search"


def main() -> int:
    load_dotenv(ENV_FILE, override=True)
    key = os.getenv("WEMAP_API_KEY", "").strip()
    endpoint = os.getenv("WEMAP_API_URL", DEFAULT_URL).strip() or DEFAULT_URL
    if not key:
        print("ERROR: WEMAP_API_KEY is empty or not loaded from backend/.env")
        return 2

    with CSV_FILE.open("r", encoding="utf-8-sig", newline="") as f:
        first = next(csv.DictReader(f), None)
    if not first:
        print("ERROR: companies.csv has no company rows")
        return 2

    province = json.loads(PROVINCE_FILE.read_text(encoding="utf-8"))
    from shapely.geometry import shape
    from shapely.ops import unary_union
    geom = unary_union([shape(ft["geometry"]) for ft in province.get("features", []) if ft.get("geometry")])
    min_lon, min_lat, max_lon, max_lat = geom.bounds
    viewbox = f"{min_lon},{max_lat},{max_lon},{min_lat}"
    params = {"q": first["address"], "viewbox": viewbox, "bounded": 1}
    headers = {
        "Authorization": f"Bearer {key}",
        "X-API-Key": key,
        "Accept": "application/json",
        "User-Agent": "HungYenResearchMarket/1.0",
    }

    req = requests.Request("GET", endpoint, params=params, headers=headers)
    session = requests.Session()
    prepared = session.prepare_request(req)
    print("Endpoint host:", requests.utils.urlparse(endpoint).netloc)
    print("Input company:", first.get("company_id", "<unknown>"))
    print("API key loaded:", bool(key))
    print("Authorization header prepared:", "Authorization" in prepared.headers)
    print("X-API-Key header prepared:", "X-API-Key" in prepared.headers)
    print("Automatic redirects: DISABLED")
    try:
        response = session.send(prepared, timeout=25, allow_redirects=False)
    except requests.RequestException as exc:
        print("REQUEST ERROR:", type(exc).__name__, str(exc))
        return 1

    print("HTTP status:", response.status_code)
    print("Final response host:", requests.utils.urlparse(response.url).netloc)
    if response.is_redirect or response.is_permanent_redirect:
        location = response.headers.get("Location", "<missing>")
        print("REDIRECT LOCATION:", location)
        print("No redirect was followed; auth headers were not forwarded to another host.")
    print("WWW-Authenticate:", response.headers.get("WWW-Authenticate", "<not provided>"))
    body = response.text.strip()
    if body:
        body = body.replace(key, "[REDACTED]")[:1500]
        print("Response body:", body)
    print("\nNo cache or GeoJSON files were created or modified.")
    return 0 if response.status_code < 400 else 1


if __name__ == "__main__":
    raise SystemExit(main())
