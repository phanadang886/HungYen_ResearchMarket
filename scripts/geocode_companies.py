#!/usr/bin/env python3
"""Geocode company addresses with WeMap v2 (query-key authentication).

Reads:  data/raw/companies/companies.csv
Cache:  data/raw/companies/geocode_cache.json
Writes: data/processed/companies.geojson

The API key is read from backend/.env and sent ONLY as query parameter `key`.
The key is never printed and never written to cache/output.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
from dotenv import load_dotenv
from shapely.geometry import Point, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = ROOT / "backend" / ".env"
CSV_FILE = ROOT / "data" / "raw" / "companies" / "companies.csv"
CACHE_FILE = ROOT / "data" / "raw" / "companies" / "geocode_cache.json"
PROVINCE_FILE = ROOT / "data" / "processed" / "province.geojson"
OUTPUT_FILE = ROOT / "data" / "processed" / "companies.geojson"
DEFAULT_ENDPOINT = "https://apis.wemap.asia/v2/geocode-2/search"
REQUEST_INTERVAL_SECONDS = 0.5
TIMEOUT_SECONDS = 20
MAX_RETRIES = 2


def now_utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def load_cache() -> dict[str, Any]:
    if not CACHE_FILE.exists():
        return {"updated_at": now_utc(), "results": {}}
    try:
        value = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        if not isinstance(value, dict) or not isinstance(value.get("results", {}), dict):
            raise ValueError("Cache không đúng cấu trúc object/results")
        value.setdefault("results", {})
        return value
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        raise RuntimeError(f"Không đọc được cache: {exc}") from exc


def save_cache(cache: dict[str, Any]) -> None:
    cache["updated_at"] = now_utc()
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = CACHE_FILE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(CACHE_FILE)


def load_rows() -> list[dict[str, str]]:
    if not CSV_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy {CSV_FILE}")
    with CSV_FILE.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        required = {"company_id", "name", "address", "source"}
        missing = required - set(reader.fieldnames or [])
        if missing:
            raise ValueError("CSV thiếu cột: " + ", ".join(sorted(missing)))
        rows = [
            {key: (value or "").strip() for key, value in row.items() if key}
            for row in reader
        ]
    seen: set[str] = set()
    for row in rows:
        cid = row.get("company_id", "")
        if not cid or cid in seen:
            raise ValueError(f"company_id trống hoặc trùng: {cid!r}")
        seen.add(cid)
        if not row.get("name") or not row.get("address"):
            raise ValueError(f"Thiếu name/address tại {cid}")
    return rows


def load_province():
    if not PROVINCE_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy {PROVINCE_FILE}")
    data = json.loads(PROVINCE_FILE.read_text(encoding="utf-8"))
    geoms = [shape(f["geometry"]) for f in data.get("features", []) if f.get("geometry")]
    if not geoms:
        raise ValueError("province.geojson không có geometry hợp lệ")
    return unary_union(geoms)


def cache_key(endpoint: str, query: str) -> str:
    return hashlib.sha256(f"{endpoint}\n{query.strip().casefold()}".encode("utf-8")).hexdigest()


def api_cache_key(endpoint: str, query: str) -> str:
    sig = endpoint + "|auth=query:key|format=json|limit=1|countrycodes=vn|lang=vi|addressdetails=1|no-viewbox"
    return cache_key(sig, query)


def legacy_fallback_key(endpoint: str, row: dict[str, str]) -> str:
    old_query = f"{row.get('address_original') or row['address']}, Hưng Yên, Việt Nam"
    return cache_key(endpoint, old_query)


def _strip_admin_prefix(value: str) -> str:
    value = value.strip()
    value = re.sub(r"^(thị trấn|thị xã|thành phố|xã|phường|thôn|huyện|quận|tỉnh|phố)\s+", "", value, flags=re.I)
    return value.strip()


def _is_detail_only(value: str) -> bool:
    value = value.strip().casefold()
    return value.startswith(("số ", "tổ dân cư", "tổ ", "đội ", "ngõ ", "ngách "))


def build_query_variants(row: dict[str, str]) -> list[tuple[str, str]]:
    """Return ordered address queries, from most specific to locality-level.

    WeMap HTTP 200 for the known-good `Hung Yen` probe confirms auth/endpoint.
    This strategy tests current address, original address, simplified locality,
    then ward-level locality when the full address has no match.
    """
    current = (row.get("address_current_admin") or row.get("address") or "").strip()
    original = (row.get("address_original") or row.get("address") or "").strip()
    ward = (row.get("ward_name") or "").strip()
    variants: list[tuple[str, str]] = []

    def add(label: str, query: str):
        query = re.sub(r"\s+", " ", query).strip(" ,")
        if query and query.casefold() not in {q.casefold() for _, q in variants}:
            variants.append((label, query))

    add("địa chỉ hiện hành", current)
    if original.casefold() != current.casefold():
        add("địa chỉ gốc", original)

    # Remove house/household/team details, retaining village/town/district/province.
    chunks = [p.strip() for p in original.split(",") if p.strip() and not _is_detail_only(p)]
    if chunks:
        simplified = ", ".join(chunks)
        add("địa danh rút gọn", simplified)
        # A second locality query removes administrative class words, e.g. 'Thị trấn'.
        clean_chunks = [_strip_admin_prefix(p) for p in chunks]
        add("địa danh không tiền tố hành chính", ", ".join(clean_chunks))

    if ward:
        add("xã/phường hiện hành", f"{ward}, Tỉnh Hưng Yên, Việt Nam")
    return variants


def expected_localities(row: dict[str, str]) -> list[str]:
    values: list[str] = []
    for key in ("ward_name", "address_current_admin", "address_original", "address"):
        raw = row.get(key, "")
        for chunk in raw.split(","):
            chunk = chunk.strip()
            if not chunk or _is_detail_only(chunk):
                continue
            clean = _strip_admin_prefix(chunk)
            low = clean.casefold()
            if low in {"hưng yên", "hung yen", "việt nam", "viet nam", "vietnam"}:
                continue
            # Avoid accepting only the province/district-wide match when a smaller
            # locality token is available.
            if len(clean) >= 4 and clean.casefold() not in {v.casefold() for v in values}:
                values.append(clean)
    return values


def candidate_label(candidate: dict[str, Any]) -> str:
    values = [candidate.get("display_name"), candidate.get("name")]
    addr = candidate.get("address")
    if isinstance(addr, dict):
        values.extend(str(v) for v in addr.values() if v is not None)
    return " | ".join(str(v) for v in values if v)


def candidate_coords(candidate: dict[str, Any]) -> tuple[float, float] | None:
    try:
        lat, lon = candidate.get("lat"), candidate.get("lon")
        if lat is not None and lon is not None:
            return float(lon), float(lat)
        # Tolerate GeoJSON-style payloads if provider changes response shape.
        geom = candidate.get("geometry")
        coords = geom.get("coordinates") if isinstance(geom, dict) else candidate.get("coordinates")
        if isinstance(coords, (list, tuple)) and len(coords) >= 2:
            return float(coords[0]), float(coords[1])
    except (TypeError, ValueError):
        return None
    return None


def requested_house_number(row: dict[str, str]) -> str | None:
    text = " ".join([row.get("address_current_admin", ""), row.get("address_original", ""), row.get("address", "")])
    match = re.search(r"\bSố\s+(\d+[A-Za-z]?)", text, flags=re.I)
    return match.group(1).casefold() if match else None


def is_house_level(candidate: dict[str, Any], row: dict[str, str], query_label: str) -> bool:
    requested = requested_house_number(row)
    address = candidate.get("address") if isinstance(candidate.get("address"), dict) else {}
    found = str(address.get("house_number", "")).strip().casefold()
    return bool(requested and found and requested == found and query_label in {"địa chỉ hiện hành", "địa chỉ gốc"})


def fetch_candidates(session: requests.Session, endpoint: str, api_key: str, query: str) -> list[dict[str, Any]]:
    params = {
        "q": query,
        "format": "json",
        "limit": 1,
        "countrycodes": "vn",
        "accept-language": "vi",
        "addressdetails": 1,
        "key": api_key,
    }
    response = session.get(
        endpoint,
        params=params,
        headers={"User-Agent": "HungYen-ResearchMarket/1.0"},
        timeout=TIMEOUT_SECONDS,
        allow_redirects=False,
    )
    if response.is_redirect or response.is_permanent_redirect:
        raise RuntimeError(f"HTTP {response.status_code}: endpoint redirect; dừng để bảo vệ query key")
    if response.status_code == 429 or 500 <= response.status_code <= 599:
        raise RuntimeError(f"HTTP {response.status_code}: WeMap tạm thời không khả dụng")
    if response.status_code in (401, 403):
        # Do not print request URL because it contains the API key.
        raise RuntimeError(f"HTTP {response.status_code}: WeMap từ chối xác thực/quyền truy cập")
    response.raise_for_status()
    payload = response.json()
    if isinstance(payload, dict) and payload.get("Error") is True:
        raise RuntimeError("WeMap API báo lỗi: " + str(payload.get("Message", "không rõ")))
    if isinstance(payload, list):
        return [x for x in payload if isinstance(x, dict)]
    if isinstance(payload, dict):
        for key in ("results", "features", "data", "items"):
            value = payload.get(key)
            if isinstance(value, list):
                return [x for x in value if isinstance(x, dict)]
    return []


def resolve_from_api(row, session, endpoint, api_key, province):
    variants = build_query_variants(row)
    localities = expected_localities(row)
    last_problem = "không có kết quả cho các biến thể địa chỉ"
    for index, (label, query) in enumerate(variants, start=1):
        print(f"  Thử {index}/{len(variants)} ({label}): {query[:110]}")
        try:
            candidates = fetch_candidates(session, endpoint, api_key, query)
        except (requests.RequestException, ValueError, RuntimeError) as exc:
            last_problem = str(exc)
            print(f"    -> Không dùng được request này: {last_problem}")
            # A service/auth/network failure is not query-specific; stop instead of
            # sending several more requests that are likely to fail too.
            break
        if not candidates:
            last_problem = "API trả HTTP thành công nhưng danh sách kết quả rỗng"
            print("    -> HTTP thành công, 0 kết quả")
            time.sleep(REQUEST_INTERVAL_SECONDS)
            continue

        rejected_outside = 0
        rejected_locality = 0
        for candidate in candidates:
            coords = candidate_coords(candidate)
            if coords is None:
                continue
            lon, lat = coords
            point = Point(lon, lat)
            if not (-180 <= lon <= 180 and -90 <= lat <= 90) or not province.covers(point):
                rejected_outside += 1
                continue
            label_text = candidate_label(candidate)
            label_fold = label_text.casefold()
            matched_locality = next((x for x in localities if x.casefold() in label_fold), None)
            if localities and matched_locality is None:
                rejected_locality += 1
                continue

            exact = is_house_level(candidate, row, label)
            status = "exact" if exact else "approximate"
            return {
                "status": status,
                "provider": "wemap_v2",
                "longitude": lon,
                "latitude": lat,
                "matched_address": label_text,
                "query": query,
                "query_variant": label,
                "matched_locality": matched_locality or "",
                "geocode_precision": "house_level" if exact else "locality_or_address_level",
                "coordinate_method": "wemap_v2_nominatim_geocoding",
                "updated_at": now_utc(),
            }, True

        if rejected_outside or rejected_locality:
            last_problem = f"có kết quả nhưng bị loại: ngoài tỉnh={rejected_outside}, không khớp địa danh={rejected_locality}"
        else:
            last_problem = "kết quả không có tọa độ WGS84 hợp lệ"
        print(f"    -> {last_problem}")
        time.sleep(REQUEST_INTERVAL_SECONDS)

    return {
        "status": "failed",
        "provider": "wemap_v2",
        "reason": last_problem,
        "attempted_queries": [q for _, q in variants],
        "updated_at": now_utc(),
    }, False


def build_feature(row: dict[str, str], result: dict[str, Any], province):
    if result.get("status") not in {"exact", "approximate", "manual"}:
        return None
    lon, lat = result.get("longitude"), result.get("latitude")
    if lon is None or lat is None or not province.covers(Point(float(lon), float(lat))):
        return None
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [float(lon), float(lat)]},
        "properties": {
            "company_id": row["company_id"],
            "name": row["name"],
            "tax_code": row.get("tax_code", ""),
            "sector": row.get("sector", ""),
            "address": row.get("address_current_admin") or row["address"],
            "ward_code": row.get("ward_code", ""),
            "ward_name": row.get("ward_name", ""),
            "geocode_status": result["status"],
            "geocode_precision": result.get("geocode_precision", "unknown"),
            "coordinate_method": result.get("coordinate_method", "unknown"),
            "coordinate_source": result.get("matched_address", ""),
            "coordinate_note": result.get("coordinate_note", ""),
            "provider": result.get("provider", "unknown"),
            "source": row.get("source", ""),
            "source_url": row.get("source_url", ""),
            "registry_status_note": row.get("status_note", row.get("verification_note", "")),
        },
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Geocode companies with WeMap v2")
    parser.add_argument("--limit", type=int, default=50)
    parser.add_argument("--retry-failed", action="store_true", help="Gọi lại các kết quả API đã failed")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit phải >= 1")

    load_dotenv(ENV_FILE, override=True)
    endpoint = os.getenv("WEMAP_API_URL", DEFAULT_ENDPOINT).strip() or DEFAULT_ENDPOINT
    auth_mode = os.getenv("WEMAP_AUTH_MODE", "query").strip().casefold()
    key_param = os.getenv("WEMAP_API_KEY_PARAM", "key").strip() or "key"
    api_key = os.getenv("WEMAP_API_KEY", "").strip()
    if not api_key:
        print(f"ERROR: Không đọc được WEMAP_API_KEY trong {ENV_FILE}", file=sys.stderr)
        return 2
    if auth_mode != "query" or key_param != "key":
        print("ERROR: Cấu hình phải là WEMAP_AUTH_MODE=query và WEMAP_API_KEY_PARAM=key", file=sys.stderr)
        return 2

    try:
        rows_all = load_rows()
        rows = rows_all[:args.limit]
        province = load_province()
        cache = load_cache()
        session = requests.Session()
        features: list[dict[str, Any]] = []
        counts = {"exact": 0, "approximate": 0, "manual": 0, "failed": 0}
        providers = {"wemap_v2": 0, "documented_fallback": 0}

        print(f"Input: {len(rows)} công ty (CSV hiện có {len(rows_all)})")
        print(f"Endpoint: {endpoint}")
        print("Auth: query parameter 'key' (đã được probe xác nhận HTTP 200)")
        print("Chiến lược: địa chỉ hiện hành -> địa chỉ gốc -> địa danh rút gọn -> xã/phường")

        processed_ids: set[str] = set()
        for row in rows:
            cid = row["company_id"]
            processed_ids.add(cid)
            primary_query = (row.get("address_current_admin") or row.get("address") or "").strip()
            live_key = api_cache_key(endpoint, primary_query)
            cached_live = cache["results"].get(live_key)
            fallback = cache["results"].get(legacy_fallback_key(endpoint, row))

            if cached_live and cached_live.get("status") in {"exact", "approximate", "manual"}:
                print(f"[{cid}] Dùng cache WeMap ({cached_live.get('status')})")
                result = dict(cached_live)
            elif cached_live and cached_live.get("status") == "failed" and not args.retry_failed:
                print(f"[{cid}] Cache WeMap đang failed; giữ fallback hiện có. Dùng --retry-failed để thử lại.")
                result = dict(fallback) if fallback and fallback.get("status") in {"exact", "approximate", "manual"} else dict(cached_live)
            else:
                print(f"[{cid}] Gọi WeMap: {row['name'][:65]}")
                result, api_success = resolve_from_api(row, session, endpoint, api_key, province)
                cache["results"][live_key] = result
                save_cache(cache)
                if not api_success and fallback and fallback.get("status") in {"exact", "approximate", "manual"}:
                    print(f"  -> WeMap chưa khớp ({result.get('reason')}); giữ fallback approximate")
                    result = dict(fallback)
                time.sleep(REQUEST_INTERVAL_SECONDS)

            status = result.get("status", "failed")
            counts[status] = counts.get(status, 0) + 1
            provider = result.get("provider", "unknown")
            providers[provider] = providers.get(provider, 0) + 1
            feature = build_feature(row, result, province)
            if feature:
                features.append(feature)
            else:
                print(f"  -> Không có feature hợp lệ: {result.get('reason', 'không có tọa độ')}")

        old_by_id: dict[str, dict[str, Any]] = {}
        if OUTPUT_FILE.exists():
            try:
                previous = json.loads(OUTPUT_FILE.read_text(encoding="utf-8"))
                for feature in previous.get("features", []):
                    old_id = (feature.get("properties") or {}).get("company_id")
                    if old_id and old_id not in processed_ids:
                        old_by_id[old_id] = feature
            except (OSError, json.JSONDecodeError, AttributeError):
                print("WARNING: companies.geojson cũ không đọc được; chỉ ghi các dòng lần này.")

        merged = list(old_by_id.values()) + features
        if not merged:
            print("Không có feature hợp lệ; không ghi đè companies.geojson.", file=sys.stderr)
            return 4
        OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT_FILE.write_text(json.dumps({"type": "FeatureCollection", "name": "companies", "features": merged}, ensure_ascii=False, indent=2), encoding="utf-8")

        print("\nKẾT QUẢ")
        print(f"GeoJSON features đã ghi/giữ lại: {len(merged)}")
        print(f"Features xử lý trong lần chạy này: {len(features)}")
        for key, value in counts.items():
            print(f"{key}: {value}")
        print("Nguồn tọa độ:")
        for key, value in providers.items():
            print(f"{key}: {value}")
        print(f"Cache: {CACHE_FILE.relative_to(ROOT)}")
        print(f"Output: {OUTPUT_FILE.relative_to(ROOT)}")
        print("Bước tiếp theo: python scripts/check_data.py --partial")
        return 0
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
