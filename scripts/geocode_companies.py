#!/usr/bin/env python3
"""Geocode company addresses for the Hung Yen Market Research project.

Reads:  data/raw/companies/companies.csv
Cache:  data/raw/companies/geocode_cache.json
Writes: data/processed/companies.geojson

IMPORTANT:
- The project plan specifies the legacy WeMap v2 endpoint.
- The default Bearer header is only a probe setting based on current public Wemap
  Services documentation; P3 must confirm that the legacy v2 endpoint accepts it.
- Do not commit backend/.env or expose the API key in logs.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
from dotenv import load_dotenv
from shapely.geometry import Point, shape

ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = ROOT / "backend" / ".env"
CSV_FILE = ROOT / "data" / "raw" / "companies" / "companies.csv"
CACHE_FILE = ROOT / "data" / "raw" / "companies" / "geocode_cache.json"
PROVINCE_FILE = ROOT / "data" / "processed" / "province.geojson"
OUTPUT_FILE = ROOT / "data" / "processed" / "companies.geojson"
DEFAULT_ENDPOINT = "https://apis.wemap.asia/v2/geocode-2/search"
REQUEST_INTERVAL_SECONDS = 0.5  # ~2 requests/second
TIMEOUT_SECONDS = 25
MAX_RETRIES = 4


def now_utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def load_cache() -> dict[str, Any]:
    if not CACHE_FILE.exists():
        return {"updated_at": now_utc(), "results": {}}
    try:
        cache = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        if not isinstance(cache, dict):
            raise ValueError("Cache root must be a JSON object")
        cache.setdefault("results", {})
        return cache
    except (json.JSONDecodeError, OSError, ValueError) as exc:
        raise RuntimeError(f"Không đọc được cache {CACHE_FILE}: {exc}") from exc


def save_cache(cache: dict[str, Any]) -> None:
    cache["updated_at"] = now_utc()
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    temp_file = CACHE_FILE.with_suffix(".json.tmp")
    temp_file.write_text(
        json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    temp_file.replace(CACHE_FILE)


def load_company_rows() -> list[dict[str, str]]:
    if not CSV_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy file đầu vào: {CSV_FILE}")

    with CSV_FILE.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        required = {"company_id", "name", "address", "source"}
        missing = required - set(reader.fieldnames or [])
        if missing:
            raise ValueError(f"companies.csv thiếu cột bắt buộc: {', '.join(sorted(missing))}")
        rows = [
            {key: (value or "").strip() for key, value in row.items() if key}
            for row in reader
        ]

    seen: set[str] = set()
    for row in rows:
        company_id = row.get("company_id", "")
        if not company_id:
            raise ValueError("Có dòng thiếu company_id trong companies.csv")
        if company_id in seen:
            raise ValueError(f"company_id bị trùng: {company_id}")
        seen.add(company_id)
        if not row.get("name") or not row.get("address"):
            raise ValueError(f"Thiếu name/address ở company_id={company_id}")
    return rows


def load_province_geometry():
    if not PROVINCE_FILE.exists():
        raise FileNotFoundError(f"Không tìm thấy ranh giới tỉnh: {PROVINCE_FILE}")
    data = json.loads(PROVINCE_FILE.read_text(encoding="utf-8"))
    features = data.get("features", [])
    if not features:
        raise ValueError("province.geojson không có feature")
    geometries = [shape(feature["geometry"]) for feature in features if feature.get("geometry")]
    if not geometries:
        raise ValueError("Không tìm thấy geometry trong province.geojson")
    # The project has one province feature, but accept multiple features safely.
    from shapely.ops import unary_union

    province = unary_union(geometries)
    min_lon, min_lat, max_lon, max_lat = province.bounds
    # Nominatim-style viewbox order: left, top, right, bottom.
    viewbox = f"{min_lon},{max_lat},{max_lon},{min_lat}"
    return province, viewbox


def cache_key(endpoint: str, query: str) -> str:
    raw = f"{endpoint}\n{query.strip().casefold()}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def build_auth(api_key: str, auth_mode: str, key_param: str) -> tuple[dict[str, str], dict[str, str]]:
    if auth_mode == "bearer":
        return {"Authorization": f"Bearer {api_key}"}, {}
    if auth_mode == "query":
        if not key_param:
            raise ValueError("WEMAP_API_KEY_PARAM phải được đặt khi WEMAP_AUTH_MODE=query")
        return {}, {key_param: api_key}
    raise ValueError("WEMAP_AUTH_MODE chỉ nhận bearer hoặc query")


def send_request(
    session: requests.Session,
    endpoint: str,
    query: str,
    viewbox: str,
    auth_headers: dict[str, str],
    auth_params: dict[str, str],
) -> Any:
    params: dict[str, Any] = {
        "q": query,
        "viewbox": viewbox,
        "bounded": 1,
    }
    params.update(auth_params)

    last_error: Exception | None = None
    for attempt in range(MAX_RETRIES + 1):
        try:
            response = session.get(
                endpoint,
                params=params,
                headers=auth_headers,
                timeout=TIMEOUT_SECONDS,
            )
            if response.status_code in (401, 403):
                raise RuntimeError(
                    f"WeMap trả HTTP {response.status_code}. Xác thực/quyền truy cập chưa đúng. "
                    "Dừng tại đây và nhờ P3 xác nhận cách truyền API key cho endpoint v2. "
                    "Không đổi endpoint hoặc tự thử các cách truyền key khác."
                )
            if response.status_code == 429 or 500 <= response.status_code <= 599:
                if attempt >= MAX_RETRIES:
                    response.raise_for_status()
                wait_seconds = min(2 ** attempt, 12)
                print(f"  API tạm bận (HTTP {response.status_code}); thử lại sau {wait_seconds}s...")
                time.sleep(wait_seconds)
                continue
            response.raise_for_status()
            try:
                return response.json()
            except ValueError as exc:
                body_preview = response.text[:500]
                raise RuntimeError(
                    f"WeMap không trả JSON hợp lệ. Nội dung đầu phản hồi: {body_preview}"
                ) from exc
        except requests.RequestException as exc:
            last_error = exc
            if attempt >= MAX_RETRIES:
                break
            wait_seconds = min(2 ** attempt, 12)
            print(f"  Lỗi kết nối; thử lại sau {wait_seconds}s...")
            time.sleep(wait_seconds)

    raise RuntimeError(f"Không gọi được WeMap sau nhiều lần thử: {last_error}")


def get_candidate_list(payload: Any) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return [item for item in payload if isinstance(item, dict)]
    if not isinstance(payload, dict):
        return []

    for key in ("features", "results", "data", "items", "result"):
        value = payload.get(key)
        if isinstance(value, list):
            return [item for item in value if isinstance(item, dict)]
        if isinstance(value, dict):
            # Some APIs wrap a single candidate under result/data.
            return [value]

    # A single candidate response.
    if any(k in payload for k in ("lat", "latitude", "lon", "longitude", "geometry", "coordinates")):
        return [payload]
    return []


def candidate_properties(candidate: dict[str, Any]) -> dict[str, Any]:
    props = candidate.get("properties")
    return props if isinstance(props, dict) else candidate


def get_coordinates(candidate: dict[str, Any]) -> tuple[float, float] | None:
    sources = [candidate_properties(candidate), candidate]
    for source in sources:
        # GeoJSON Point: coordinates are [longitude, latitude].
        geometry = source.get("geometry")
        if isinstance(geometry, dict):
            coords = geometry.get("coordinates")
            if isinstance(coords, (list, tuple)) and len(coords) >= 2:
                try:
                    return float(coords[0]), float(coords[1])
                except (TypeError, ValueError):
                    pass
        coords = source.get("coordinates")
        if isinstance(coords, (list, tuple)) and len(coords) >= 2:
            try:
                return float(coords[0]), float(coords[1])
            except (TypeError, ValueError):
                pass
        pairs = (
            ("lon", "lat"),
            ("lng", "lat"),
            ("longitude", "latitude"),
        )
        for lon_key, lat_key in pairs:
            if source.get(lon_key) is not None and source.get(lat_key) is not None:
                try:
                    return float(source[lon_key]), float(source[lat_key])
                except (TypeError, ValueError):
                    continue
    return None


def candidate_label(candidate: dict[str, Any]) -> str:
    props = candidate_properties(candidate)
    for key in ("display_name", "formatted_address", "formatted", "label", "place_name", "address", "name", "text"):
        value = props.get(key) or candidate.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return ""


def infer_status(candidate: dict[str, Any], original_address: str) -> str:
    props = candidate_properties(candidate)
    address_detail = props.get("address")
    if isinstance(address_detail, dict) and address_detail.get("house_number"):
        return "exact"

    candidate_type = " ".join(
        str(props.get(key, "")) for key in ("type", "class", "place_type", "layer")
    ).casefold()
    if any(word in candidate_type for word in ("house", "building", "address", "housenumber")):
        return "exact"

    # Without explicit house-level evidence, classify conservatively.
    return "approximate"


def geocode_one(
    row: dict[str, str],
    session: requests.Session,
    endpoint: str,
    viewbox: str,
    auth_headers: dict[str, str],
    auth_params: dict[str, str],
    cache: dict[str, Any],
    province,
    retry_failed: bool,
) -> dict[str, Any]:
    company_id = row["company_id"]
    query = f"{row['address']}, Hưng Yên, Việt Nam"
    key = cache_key(endpoint, query)
    cached = cache["results"].get(key)

    if cached and (cached.get("status") != "failed" or not retry_failed):
        print(f"[{company_id}] Dùng cache ({cached.get('status')})")
        result = dict(cached)
    else:
        print(f"[{company_id}] Gọi WeMap: {row['name'][:55]}")
        payload = send_request(session, endpoint, query, viewbox, auth_headers, auth_params)
        candidates = get_candidate_list(payload)
        if not candidates:
            result = {
                "status": "failed",
                "reason": "no_candidate_or_unrecognized_response",
                "query": query,
                "updated_at": now_utc(),
            }
        else:
            chosen = candidates[0]
            coords = get_coordinates(chosen)
            label = candidate_label(chosen)
            if coords is None:
                result = {
                    "status": "failed",
                    "reason": "candidate_has_no_recognized_coordinates",
                    "query": query,
                    "response_keys": list(chosen.keys()),
                    "updated_at": now_utc(),
                }
            else:
                lon, lat = coords
                point = Point(lon, lat)
                if not (-180 <= lon <= 180 and -90 <= lat <= 90):
                    result = {
                        "status": "failed",
                        "reason": "coordinates_out_of_wgs84_range",
                        "query": query,
                        "updated_at": now_utc(),
                    }
                elif not province.covers(point):
                    result = {
                        "status": "failed",
                        "reason": "point_outside_hung_yen_boundary",
                        "query": query,
                        "longitude": lon,
                        "latitude": lat,
                        "matched_address": label,
                        "updated_at": now_utc(),
                    }
                else:
                    result = {
                        "status": infer_status(chosen, row["address"]),
                        "longitude": lon,
                        "latitude": lat,
                        "matched_address": label,
                        "query": query,
                        "updated_at": now_utc(),
                    }
        cache["results"][key] = result
        save_cache(cache)
        time.sleep(REQUEST_INTERVAL_SECONDS)

    feature = None
    if result.get("status") in {"exact", "approximate", "manual"}:
        lon = result.get("longitude")
        lat = result.get("latitude")
        if lon is not None and lat is not None and province.covers(Point(float(lon), float(lat))):
            feature = {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [float(lon), float(lat)]},
                "properties": {
                    "company_id": row["company_id"],
                    "name": row["name"],
                    "tax_code": row.get("tax_code", ""),
                    "sector": row.get("sector", ""),
                    "address": row.get("address_current_admin") or row["address"],
                    "ward_code": row.get("ward_code", ""),
                    "geocode_status": result["status"],
                    "source": row.get("source", ""),
                    "source_url": row.get("source_url", ""),
                    "address_original": row.get("address_original") or row["address"],
                    "ward_name": row.get("ward_name", ""),
                    "geocode_precision": result.get("geocode_precision", "unknown"),
                    "coordinate_method": result.get("coordinate_method", "wemap_geocoding_api_v2"),
                    "coordinate_source": result.get("matched_address", ""),
                    "coordinate_source_url": result.get("coordinate_source_url", ""),
                    "coordinate_note": result.get("coordinate_note", ""),
                    "provider": result.get("provider", "wemap_v2"),
                    "registry_status_note": row.get("status_note", ""),
                },
            }
    return {"result": result, "feature": feature}


def preflight_cache(rows: list[dict[str, str]], endpoint: str, cache: dict[str, Any]) -> None:
    """Ensure every requested company has an acceptable cached result. No network calls."""
    missing = []
    invalid = []
    for row in rows:
        query = f"{row['address']}, Hưng Yên, Việt Nam"
        key = cache_key(endpoint, query)
        result = cache.get("results", {}).get(key)
        if not result:
            missing.append(row['company_id'])
        elif result.get("status") not in {"exact", "approximate", "manual"}:
            invalid.append(f"{row['company_id']}={result.get('status')}")
        elif result.get("longitude") is None or result.get("latitude") is None:
            invalid.append(f"{row['company_id']}=missing_coordinates")
    if missing or invalid:
        bits = []
        if missing:
            bits.append("thiếu cache: " + ", ".join(missing))
        if invalid:
            bits.append("cache không dùng được: " + ", ".join(invalid))
        raise RuntimeError("--cached-only không thực hiện request vì " + "; ".join(bits))


def main() -> int:
    parser = argparse.ArgumentParser(description="Geocode companies with WeMap v2")
    parser.add_argument("--limit", type=int, default=50, help="Số công ty tối đa xử lý (mặc định 50)")
    parser.add_argument("--retry-failed", action="store_true", help="Gọi lại các địa chỉ đã cache là failed")
    parser.add_argument("--cached-only", action="store_true", help="Chỉ dùng cache; tuyệt đối không gọi API")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit phải >= 1")
    if args.cached_only and args.retry_failed:
        parser.error("Không dùng --retry-failed cùng --cached-only")

    load_dotenv(ENV_FILE, override=True)
    endpoint = os.getenv("WEMAP_API_URL", DEFAULT_ENDPOINT).strip() or DEFAULT_ENDPOINT
    auth_mode = os.getenv("WEMAP_AUTH_MODE", "bearer").strip().casefold()
    key_param = os.getenv("WEMAP_API_KEY_PARAM", "").strip()

    try:
        rows_all = load_company_rows()
        rows = rows_all[: args.limit]
        province, viewbox = load_province_geometry()
        cache = load_cache()

        if args.cached_only:
            preflight_cache(rows, endpoint, cache)
            auth_headers, auth_params = {}, {}
            shown_mode = "cached-only (không gọi API)"
        else:
            api_key = os.getenv("WEMAP_API_KEY", "").strip()
            if not api_key:
                print(f"ERROR: Không đọc được WEMAP_API_KEY trong {ENV_FILE}", file=sys.stderr)
                return 2
            auth_headers, auth_params = build_auth(api_key, auth_mode, key_param)
            shown_mode = auth_mode + " (không hiển thị API key)"

        print(f"Input: {len(rows)} công ty (CSV hiện có {len(rows_all)})")
        print(f"Endpoint: {endpoint}")
        print("Auth mode: " + shown_mode)
        if args.cached_only:
            print("Chế độ cache-only: không có request mạng nào được gửi.")
        else:
            print("Đang chạy; mỗi request cách nhau ít nhất 0,5 giây...")

        session = requests.Session()
        features: list[dict[str, Any]] = []
        status_counts = {"exact": 0, "approximate": 0, "manual": 0, "failed": 0}

        for row in rows:
            try:
                result = geocode_one(
                    row, session, endpoint, viewbox, auth_headers, auth_params,
                    cache, province, args.retry_failed
                )
            except Exception as exc:
                print(f"ERROR tại {row.get('company_id')}: {exc}", file=sys.stderr)
                print("Đã dừng để tránh tiếp tục gọi API khi cấu hình chưa đúng.", file=sys.stderr)
                return 3

            status = result["result"].get("status", "failed")
            status_counts[status] = status_counts.get(status, 0) + 1
            if result["feature"]:
                features.append(result["feature"])
            else:
                print(f"  -> {status}: {result['result'].get('reason', 'no valid point')}")

        if not features:
            print("Không có điểm hợp lệ; không ghi đè companies.geojson.", file=sys.stderr)
            print("Kiểm tra endpoint/auth/JSON response với P3 trước khi chạy lại.", file=sys.stderr)
            return 4

        output = {
            "type": "FeatureCollection",
            "name": "companies",
            "features": features,
        }
        OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT_FILE.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")

        print("\nKẾT QUẢ")
        print(f"GeoJSON hợp lệ về vị trí: {len(features)} điểm")
        for status, count in status_counts.items():
            print(f"{status}: {count}")
        print(f"Cache: {CACHE_FILE.relative_to(ROOT)}")
        print(f"Output: {OUTPUT_FILE.relative_to(ROOT)}")
        print("Bước tiếp theo: python scripts/check_data.py --partial")
        return 0

    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
