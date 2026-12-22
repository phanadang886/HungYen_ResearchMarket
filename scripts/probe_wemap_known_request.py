#!/usr/bin/env python3
"""One-request connectivity/auth probe for the project's WeMap v2 endpoint.

Loads WEMAP_API_KEY from backend/.env, sends the known-good minimal request
shape supplied by the project teammate, and never prints the request URL/key.
Does not modify cache or GeoJSON.
"""
from pathlib import Path
import json
import os
import sys

import requests
from dotenv import load_dotenv

ROOT = Path.cwd()
ENV_FILE = ROOT / "backend" / ".env"
ENDPOINT = "https://apis.wemap.asia/v2/geocode-2/search"

if not ENV_FILE.is_file():
    print(f"ERROR: Không tìm thấy {ENV_FILE}")
    sys.exit(2)

load_dotenv(ENV_FILE, override=True)
api_key = os.getenv("WEMAP_API_KEY", "").strip()
if not api_key:
    print("ERROR: Không đọc được WEMAP_API_KEY từ backend/.env")
    sys.exit(2)

params = {
    "q": "Hung Yen",
    "format": "json",
    "limit": 1,
    "countrycodes": "vn",
    "accept-language": "vi",
    "addressdetails": 1,
    "key": api_key,
}

print("Endpoint host: apis.wemap.asia")
print("Test query: Hung Yen")
print("API key loaded: True")
print("Auth method: query parameter 'key'")
print("Extra viewbox/bounded params: not included (matching the known-good sample)")
try:
    response = requests.get(ENDPOINT, params=params, timeout=15, allow_redirects=False)
    print("HTTP status:", response.status_code)
    print("Content-Type:", response.headers.get("Content-Type", "<not provided>"))
    if response.is_redirect or response.is_permanent_redirect:
        print("Redirect:", response.headers.get("Location", "<not provided>"))
        sys.exit(3)
    try:
        payload = response.json()
        print("JSON response:")
        print(json.dumps(payload, ensure_ascii=False, indent=2)[:1800])
    except ValueError:
        print("Response body:")
        print((response.text or "")[:1000])
    if response.status_code == 200:
        print("RESULT: HTTP 200 — key/query format accepted for this test query.")
        sys.exit(0)
    if response.status_code == 401:
        print("RESULT: HTTP 401 — API key was not accepted by the endpoint.")
        sys.exit(4)
    if response.status_code == 503:
        print("RESULT: HTTP 503 — service temporarily unavailable; cannot conclude key validity.")
        sys.exit(5)
    print("RESULT: Non-200 response; inspect status/body above.")
    sys.exit(6)
except requests.RequestException as exc:
    # Do not print str(exc): it may contain the full URL and query key.
    print("NETWORK ERROR:", type(exc).__name__)
    print("RESULT: Request did not complete; cache and GeoJSON were not changed.")
    sys.exit(7)
