#!/usr/bin/env python3
"""Geocode company addresses with WeMap v2 (query-key authentication).

Reads:  data/raw/companies/companies.csv
Cache:  data/raw/companies/geocode_cache.json
Writes: data/processed/companies.geojson
        data/processed/companies_geocode_review.csv

API key is read from backend/.env and sent ONLY via query parameter `key`.
The key is never printed and never written to cache or output files.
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
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
from dotenv import load_dotenv
from shapely.geometry import Point, shape
from shapely.ops import unary_union

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = ROOT / "backend" / ".env"
CSV_FILE = ROOT / "data" / "raw" / "companies" / "companies.csv"
CACHE_FILE = ROOT / "data" / "raw" / "companies" / "geocode_cache.json"
PROVINCE_FILE = ROOT / "data" / "processed" / "province.geojson"
WARDS_FILE = ROOT / "data" / "processed" / "wards.geojson"
OUTPUT_FILE = ROOT / "data" / "processed" / "companies.geojson"
REVIEW_FILE = ROOT / "data" / "processed" / "companies_geocode_review.csv"

DEFAULT_ENDPOINT = "https://apis.wemap.asia/v2/geocode-2/search"
REQUEST_INTERVAL_SECONDS = 0.5  # ~2 requests/second
TIMEOUT_SECONDS = 20
MAX_RETRIES = 2
RETRY_BACKOFF_SECONDS = (1.0, 2.0)
CANDIDATE_LIMIT = 5
VALID_EXPORT_STATUSES = {"exact", "approximate", "manual"}


class RateLimiter:
    """Enforce minimum delay between outbound HTTP requests."""

    def __init__(self, interval_seconds: float) -> None:
        self.interval = interval_seconds
        self._last_ts = 0.0

    def wait(self) -> None:
        now = time.monotonic()
        elapsed = now - self._last_ts
        if self._last_ts > 0 and elapsed < self.interval:
            time.sleep(self.interval - elapsed)
        self._last_ts = time.monotonic()


def now_utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def sanitize_text(text: str, api_key: str = "") -> str:
    cleaned = str(text or "")
    if api_key:
        cleaned = cleaned.replace(api_key, "[REDACTED]")
    cleaned = re.sub(r"([?&](?:key|api_key)=)[^&\s'\"]+", r"\1[REDACTED]", cleaned, flags=re.I)
    return cleaned


def fold_vi(text: str) -> str:
    """Lowercase and strip Vietnamese diacritics for robust locality matching."""
    text = (text or "").replace("đ", "d").replace("Đ", "D")
    norm = unicodedata.normalize("NFKD", text)
    no_marks = "".join(ch for ch in norm if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", no_marks).strip().casefold()


def load_cache() -> dict[str, Any]:
    if not CACHE_FILE.exists():
        return {"updated_at": now_utc(), "results": {}}
    try:
        value = json.loads(CACHE_FILE.read_text(encoding="utf-8-sig"))
        if not isinstance(value, dict) or not isinstance(value.get("results", {}), dict):
            raise ValueError("Cache không đúng cấu trúc object/results")
        value.setdefault("results", {})
        return value
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        raise RuntimeError(f"Không đọc được cache: {exc}") from exc


def update_cache_provider_note(cache: dict[str, Any]) -> None:
    results = cache.get("results", {}).values()
    wemap_ok = sum(
        1 for item in results
        if isinstance(item, dict)
        and item.get("provider") == "wemap_v2"
        and item.get("status") in VALID_EXPORT_STATUSES
    )
    wemap_failed = sum(
        1 for item in results
        if isinstance(item, dict)
        and item.get("provider") == "wemap_v2"
        and item.get("status") == "failed"
    )
    fallback_ok = sum(
        1 for item in results
        if isinstance(item, dict)
        and item.get("provider") == "documented_fallback"
        and item.get("status") in VALID_EXPORT_STATUSES
    )
    cache["provider_note"] = (
        f"Cache theo truy vấn (không phải số công ty/features): wemap_v2 hợp lệ={wemap_ok} mục, "
        f"wemap_v2 failed={wemap_failed} mục, documented_fallback={fallback_ok} mục. "
        "Thống kê theo công ty lấy từ companies.geojson/companies_geocode_review.csv. Không lưu API key."
    )


def save_cache(cache: dict[str, Any]) -> None:
    update_cache_provider_note(cache)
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
    data = json.loads(PROVINCE_FILE.read_text(encoding="utf-8-sig"))
    geoms = [shape(f["geometry"]) for f in data.get("features", []) if f.get("geometry")]
    if not geoms:
        raise ValueError("province.geojson không có geometry hợp lệ")
    return unary_union(geoms)


def load_wards() -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
    if not WARDS_FILE.exists():
        return {}, {}
    data = json.loads(WARDS_FILE.read_text(encoding="utf-8-sig"))
    wards: dict[str, dict[str, Any]] = {}
    ward_geoms: dict[str, Any] = {}
    for feat in data.get("features", []):
        props = feat.get("properties") or {}
        code = str(props.get("ward_code") or "").strip()
        if code and feat.get("geometry"):
            wards[code] = feat
            ward_geoms[code] = shape(feat["geometry"])
    return wards, ward_geoms


def cache_key(endpoint: str, query: str) -> str:
    return hashlib.sha256(f"{endpoint}\n{query.strip().casefold()}".encode("utf-8")).hexdigest()


def api_cache_key(endpoint: str, query: str, use_viewbox: bool) -> str:
    vb_tag = "with-viewbox" if use_viewbox else "no-viewbox"
    sig = f"{endpoint}|auth=query:key|format=json|limit={CANDIDATE_LIMIT}|countrycodes=vn|lang=vi|addressdetails=1|{vb_tag}"
    return cache_key(sig, query)


def legacy_fallback_key(endpoint: str, row: dict[str, str]) -> str:
    old_query = f"{row.get('address_original') or row['address']}, Hưng Yên, Việt Nam"
    return cache_key(endpoint, old_query)


def _strip_admin_prefix(value: str) -> str:
    value = value.strip()
    value = re.sub(
        r"^(thị trấn|thị xã|thành phố|xã|phường|thôn|huyện|quận|tỉnh|phố|khu công nghiệp|khu đô thị)\s+",
        "",
        value,
        flags=re.I,
    )
    return value.strip()


def _is_detail_only(value: str) -> bool:
    low = value.strip().casefold()
    return low.startswith(("số ", "tổ dân cư", "tổ ", "đội ", "ngõ ", "ngách ", "thu", "lô "))


def build_query_variants(row: dict[str, str]) -> list[tuple[str, str]]:
    """Build ordered queries from most specific address to locality-level."""
    current = (row.get("address_current_admin") or row.get("address") or "").strip()
    original = (row.get("address_original") or row.get("address") or "").strip()
    ward = (row.get("ward_name") or "").strip()
    variants: list[tuple[str, str]] = []

    def add(label: str, query: str) -> None:
        query = re.sub(r"\s+", " ", query).strip(" ,")
        if query and query.casefold() not in {q.casefold() for _, q in variants}:
            variants.append((label, query))

    add("địa chỉ hiện hành", current)
    if original.casefold() != current.casefold():
        add("địa chỉ gốc", original)

    for source_addr, prefix in ((original, "gốc"), (current, "hiện hành")):
        chunks = [p.strip() for p in source_addr.split(",") if p.strip() and not _is_detail_only(p)]
        if chunks:
            add(f"địa danh rút gọn ({prefix})", ", ".join(chunks))
            clean_chunks = [_strip_admin_prefix(p) for p in chunks if _strip_admin_prefix(p)]
            if clean_chunks:
                add(f"địa danh không tiền tố ({prefix})", ", ".join(clean_chunks))

    if ward:
        add("xã/phường hiện hành", f"{ward}, Tỉnh Hưng Yên, Việt Nam")
        clean_ward = _strip_admin_prefix(ward)
        if clean_ward:
            add("tên xã/phường rút gọn", f"{clean_ward}, Hưng Yên, Việt Nam")
    return variants


def expected_localities(row: dict[str, str]) -> list[str]:
    """Return informative address tokens, excluding broad admin-only labels.

    A ward/province match alone is not enough to identify a business or project
    location. Keep company name, street, hamlet, industrial-park and lot-area
    labels so a generic ward centroid or unrelated POI is not accepted.
    """
    values: list[str] = []
    seen_folded: set[str] = set()
    skip = {"hung yen", "viet nam", "vietnam"}
    admin_prefix = re.compile(
        r"^(xã|phường|thị trấn|thị xã|huyện|quận|tỉnh|thành phố)\s+",
        flags=re.I,
    )

    company_name = (row.get("name") or "").strip()
    if company_name:
        values.append(company_name)
        seen_folded.add(fold_vi(company_name))

    for key in ("address_current_admin", "address_original", "address"):
        raw = row.get(key, "")
        for chunk in raw.split(","):
            chunk = chunk.strip()
            if not chunk or _is_detail_only(chunk):
                continue
            # Skip components that only name an administrative unit. They are
            # used for polygon validation, not as evidence of a specific place.
            if admin_prefix.match(chunk):
                continue
            clean = _strip_admin_prefix(chunk)
            folded = fold_vi(clean)
            if not folded or folded in skip or folded.isdigit():
                continue
            if len(folded) >= 3 and folded not in seen_folded:
                seen_folded.add(folded)
                values.append(clean)
    return values


def candidate_label(candidate: dict[str, Any]) -> str:
    values = [candidate.get("display_name"), candidate.get("name")]
    addr = candidate.get("address")
    if isinstance(addr, dict):
        values.extend(str(v) for v in addr.values() if v is not None)
    seen: set[str] = set()
    parts: list[str] = []
    for item in values:
        text = str(item).strip()
        if text and text.casefold() not in seen:
            seen.add(text.casefold())
            parts.append(text)
    return " | ".join(parts)


def candidate_coords(candidate: dict[str, Any]) -> tuple[float, float] | None:
    try:
        lat, lon = candidate.get("lat"), candidate.get("lon")
        if lat is not None and lon is not None:
            return float(lon), float(lat)
        geom = candidate.get("geometry")
        coords = geom.get("coordinates") if isinstance(geom, dict) else candidate.get("coordinates")
        if isinstance(coords, (list, tuple)) and len(coords) >= 2:
            return float(coords[0]), float(coords[1])
    except (TypeError, ValueError):
        return None
    return None


def requested_house_number(row: dict[str, str]) -> str | None:
    text = " ".join([
        row.get("address_current_admin", ""),
        row.get("address_original", ""),
        row.get("address", ""),
    ])
    match = re.search(r"\bSố\s+(\d+[A-Za-z]?)", text, flags=re.I)
    return match.group(1).casefold() if match else None


def is_house_level(candidate: dict[str, Any], row: dict[str, str], query_label: str) -> bool:
    requested = requested_house_number(row)
    address = candidate.get("address") if isinstance(candidate.get("address"), dict) else {}
    found = str(address.get("house_number", "")).strip().casefold()
    return bool(requested and found and requested == found and query_label in {"địa chỉ hiện hành", "địa chỉ gốc"})


def fetch_candidates(
    session: requests.Session,
    limiter: RateLimiter,
    endpoint: str,
    api_key: str,
    query: str,
    viewbox: str | None = None,
) -> tuple[list[dict[str, Any]], bool, str]:
    """Return (candidates, is_transient_error, error_message)."""
    params: dict[str, Any] = {
        "q": query,
        "format": "json",
        "limit": CANDIDATE_LIMIT,
        "countrycodes": "vn",
        "accept-language": "vi",
        "addressdetails": 1,
        "key": api_key,
    }
    if viewbox:
        params["viewbox"] = viewbox
        params["bounded"] = 1

    for attempt in range(MAX_RETRIES + 1):
        limiter.wait()
        try:
            response = session.get(
                endpoint,
                params=params,
                headers={"User-Agent": "HungYen-ResearchMarket/1.0"},
                timeout=TIMEOUT_SECONDS,
                allow_redirects=False,
            )
        except requests.RequestException as exc:
            err = f"Lỗi mạng ({type(exc).__name__}): {sanitize_text(str(exc), api_key)}"
            if attempt < MAX_RETRIES:
                delay = RETRY_BACKOFF_SECONDS[min(attempt, len(RETRY_BACKOFF_SECONDS) - 1)]
                print(f"    -> {err}; thử lại sau {delay:.1f}s ({attempt + 1}/{MAX_RETRIES})")
                time.sleep(delay)
                continue
            return [], True, err

        if response.is_redirect or response.is_permanent_redirect:
            return [], True, f"HTTP {response.status_code}: endpoint redirect; dừng để bảo vệ query key"

        if response.status_code in (401, 403):
            return [], True, f"HTTP {response.status_code}: WeMap từ chối xác thực/quyền truy cập"

        if response.status_code == 429 or 500 <= response.status_code <= 599:
            err = f"HTTP {response.status_code}: WeMap tạm thời không khả dụng"
            if attempt < MAX_RETRIES:
                delay = RETRY_BACKOFF_SECONDS[min(attempt, len(RETRY_BACKOFF_SECONDS) - 1)]
                print(f"    -> {err}; thử lại sau {delay:.1f}s ({attempt + 1}/{MAX_RETRIES})")
                time.sleep(delay)
                continue
            return [], True, err

        if response.status_code >= 400:
            return [], False, f"HTTP {response.status_code}: yêu cầu không hợp lệ"

        try:
            payload = response.json()
        except ValueError:
            return [], True, "Phản hồi WeMap không phải JSON hợp lệ"

        if isinstance(payload, dict) and payload.get("Error") is True:
            msg = sanitize_text(str(payload.get("Message", "không rõ")), api_key)
            return [], True, f"WeMap API báo lỗi: {msg}"

        if isinstance(payload, list):
            return [x for x in payload if isinstance(x, dict)], False, ""
        if isinstance(payload, dict):
            for key in ("results", "features", "data", "items"):
                value = payload.get(key)
                if isinstance(value, list):
                    return [x for x in value if isinstance(x, dict)], False, ""
        return [], False, ""

    return [], True, "Hết số lần thử lại"


def resolve_from_api(
    row: dict[str, str],
    session: requests.Session,
    limiter: RateLimiter,
    endpoint: str,
    api_key: str,
    province,
    ward_geoms: dict[str, Any],
    viewbox: str | None,
) -> tuple[dict[str, Any], bool, bool]:
    """Return (result_dict, api_success, should_cache)."""
    variants = build_query_variants(row)
    localities = expected_localities(row)
    ward_code = str(row.get("ward_code") or "").strip()
    ward_geom = ward_geoms.get(ward_code)
    last_problem = "không có kết quả cho các biến thể địa chỉ"

    for index, (label, query) in enumerate(variants, start=1):
        print(f"  Thử {index}/{len(variants)} ({label}): {query[:110]}")
        candidates, is_transient, err_msg = fetch_candidates(
            session, limiter, endpoint, api_key, query, viewbox=viewbox
        )
        if is_transient:
            print(f"    -> Lỗi tạm thời/xác thực: {err_msg} (không lưu failed vào cache)")
            return {
                "status": "failed",
                "provider": "wemap_v2",
                "reason": err_msg,
                "transient": True,
                "updated_at": now_utc(),
            }, False, False

        if err_msg:
            last_problem = err_msg
            print(f"    -> {err_msg}")
            continue

        if not candidates:
            last_problem = "API trả HTTP 200 nhưng danh sách kết quả rỗng"
            print("    -> HTTP 200, 0 kết quả")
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

            in_ward = bool(ward_geom.covers(point)) if ward_geom is not None else False
            label_text = candidate_label(candidate)
            label_folded = fold_vi(label_text)
            matched_locality = next((x for x in localities if fold_vi(x) in label_folded), None)

            # Strict acceptance: when a target ward is known, the candidate
            # MUST fall inside that ward. It must ALSO match an informative
            # place token (company name, street, hamlet, industrial park, etc.).
            # Being somewhere in the province/ward is not proof of a business site.
            if ward_geom is not None and not in_ward:
                rejected_outside += 1
                continue
            if not localities or matched_locality is None:
                rejected_locality += 1
                continue

            exact = is_house_level(candidate, row, label)
            status = "exact" if exact else "approximate"
            precision = "house_level" if exact else ("ward_or_place_level" if in_ward else "locality_or_address_level")
            note = (
                "Khớp số nhà từ WeMap Geocoding API v2."
                if exact
                else f"Kết quả WeMap Geocoding API v2 theo biến thể '{label}' (độ chính xác {precision})."
            )
            return {
                "status": status,
                "provider": "wemap_v2",
                "longitude": lon,
                "latitude": lat,
                "matched_address": label_text,
                "query": query,
                "query_variant": label,
                "matched_locality": matched_locality or "",
                "geocode_precision": precision,
                "coordinate_method": "wemap_v2_nominatim_geocoding",
                "coordinate_source_url": endpoint,
                "coordinate_note": note,
                "in_assigned_ward": in_ward,
                "updated_at": now_utc(),
            }, True, True

        if rejected_outside or rejected_locality:
            last_problem = (
                f"có {len(candidates)} kết quả nhưng bị loại: "
                f"ngoài tỉnh={rejected_outside}, không khớp địa danh/xã={rejected_locality}"
            )
        else:
            last_problem = "kết quả không có tọa độ WGS84 hợp lệ"
        print(f"    -> {last_problem}")

    return {
        "status": "failed",
        "provider": "wemap_v2",
        "reason": last_problem,
        "attempted_queries": [q for _, q in variants],
        "updated_at": now_utc(),
    }, False, True


def cached_result_matches_row(
    result: dict[str, Any],
    row: dict[str, str],
    province,
    ward_geoms: dict[str, Any],
) -> bool:
    """Do not reuse a cached point unless it still matches this row and ward."""
    if result.get("status") not in VALID_EXPORT_STATUSES:
        return False
    try:
        lon = float(result.get("longitude"))
        lat = float(result.get("latitude"))
    except (TypeError, ValueError):
        return False
    point = Point(lon, lat)
    if not province.covers(point):
        return False

    ward_code = str(row.get("ward_code") or "").strip()
    ward_geom = ward_geoms.get(ward_code)
    if ward_geom is not None and not ward_geom.covers(point):
        return False

    matched_address = fold_vi(str(result.get("matched_address") or ""))
    localities = expected_localities(row)
    return bool(localities and any(fold_vi(token) in matched_address for token in localities))


def build_feature_and_review(
    row: dict[str, str],
    result: dict[str, Any],
    province,
    wards: dict[str, dict[str, Any]],
    ward_geoms: dict[str, Any],
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    if result.get("status") not in VALID_EXPORT_STATUSES:
        return None, None
    lon, lat = result.get("longitude"), result.get("latitude")
    if lon is None or lat is None:
        return None, None
    lon_f, lat_f = float(lon), float(lat)
    point = Point(lon_f, lat_f)
    if not province.covers(point):
        return None, None

    ward_code = str(row.get("ward_code") or "").strip()
    ward_name = row.get("ward_name") or (
        wards[ward_code]["properties"].get("name", "") if ward_code in wards else ""
    )
    in_ward = bool(ward_geoms[ward_code].covers(point)) if ward_code in ward_geoms else False
    # Never export a point that falls outside the assigned ward polygon.
    if ward_code in ward_geoms and not in_ward:
        return None, None
    # Also reject legacy/fallback Wemap cache points that do not match an
    # informative token from this company's address or company name.
    if result.get("provider") == "wemap_v2":
        matched_address = fold_vi(str(result.get("matched_address") or ""))
        localities = expected_localities(row)
        if not localities or not any(fold_vi(token) in matched_address for token in localities):
            return None, None
    current_address = row.get("address_current_admin") or row["address"]
    original_address = row.get("address_original") or row["address"]
    precision = result.get("geocode_precision") or (
        "ward_level" if result.get("coordinate_method") == "ward_polygon_representative_point" else "ward_or_place_level"
    )
    registry_note = (
        row.get("status_note")
        or row.get("verification_note")
        or "Chưa xác minh trạng thái hoạt động trong đợt T017."
    )

    props = {
        "company_id": row["company_id"],
        "name": row["name"],
        "tax_code": row.get("tax_code", ""),
        "sector": row.get("sector", ""),
        "address": current_address,
        "ward_code": ward_code,
        "geocode_status": result["status"],
        "source": row.get("source", ""),
        "source_url": row.get("source_url", ""),
        "address_original": original_address,
        "ward_name": ward_name,
        "geocode_precision": precision,
        "coordinate_method": result.get("coordinate_method", "unknown"),
        "coordinate_source": result.get("matched_address", ""),
        "coordinate_source_url": result.get("coordinate_source_url", ""),
        "coordinate_note": result.get("coordinate_note", ""),
        "coordinate_checked_in_ward_polygon": in_ward,
        "provider": result.get("provider", "unknown"),
        "registry_status_note": registry_note,
    }
    feature = {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [lon_f, lat_f]},
        "properties": props,
    }
    review_row = {
        "company_id": row["company_id"],
        "name": row["name"],
        "tax_code": row.get("tax_code", ""),
        "sector": row.get("sector", ""),
        "industry_code": row.get("industry_code", ""),
        "industry_name": row.get("industry_name", ""),
        "address_original": original_address,
        "address_current_admin": current_address,
        "ward_code": ward_code,
        "ward_name": ward_name,
        "longitude": lon_f,
        "latitude": lat_f,
        "geocode_status": result["status"],
        "geocode_precision": precision,
        "coordinate_method": result.get("coordinate_method", "unknown"),
        "coordinate_source": result.get("matched_address", ""),
        "coordinate_source_url": result.get("coordinate_source_url", ""),
        "coordinate_note": result.get("coordinate_note", ""),
        "provider": result.get("provider", "unknown"),
        "industry_source_url": row.get("industry_source_url", ""),
        "point_inside_current_ward": in_ward,
        "registry_status_note": registry_note,
        "registry_status_source_url": row.get("registry_status_source_url") or row.get("source_url", ""),
    }
    return feature, review_row


def write_review_csv(review_rows: list[dict[str, Any]]) -> None:
    if not review_rows:
        return
    REVIEW_FILE.parent.mkdir(parents=True, exist_ok=True)
    cols = list(review_rows[0].keys())
    with REVIEW_FILE.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=cols)
        writer.writeheader()
        writer.writerows(review_rows)


def main() -> int:
    parser = argparse.ArgumentParser(description="Geocode companies with WeMap v2")
    parser.add_argument("--limit", type=int, default=50, help="Số công ty đầu tiên xử lý từ CSV")
    parser.add_argument("--retry-failed", action="store_true", help="Gọi lại các kết quả API đã failed")
    parser.add_argument("--cached-only", action="store_true", help="Chỉ dựng output từ cache, không gọi WeMap")
    parser.add_argument("--use-viewbox", action="store_true", help="Gửi thêm viewbox/bounded=1 của tỉnh Hưng Yên")
    parser.add_argument("--prune-stale-failed", action="store_true", help="Xóa các bản ghi failed cũ trong cache trước khi chạy")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit phải >= 1")

    load_dotenv(ENV_FILE, override=True)
    endpoint = os.getenv("WEMAP_API_URL", DEFAULT_ENDPOINT).strip() or DEFAULT_ENDPOINT
    auth_mode = os.getenv("WEMAP_AUTH_MODE", "query").strip().casefold()
    key_param = os.getenv("WEMAP_API_KEY_PARAM", "key").strip() or "key"
    api_key = os.getenv("WEMAP_API_KEY", "").strip()

    if not args.cached_only:
        if not api_key:
            print(f"ERROR: Không đọc được WEMAP_API_KEY trong {ENV_FILE}", file=sys.stderr)
            return 2
        if auth_mode != "query" or key_param != "key":
            print("ERROR: Cấu hình phải là WEMAP_AUTH_MODE=query và WEMAP_API_KEY_PARAM=key", file=sys.stderr)
            return 2

    try:
        rows_all = load_rows()
        target_rows = rows_all[: args.limit]
        target_ids = {r["company_id"] for r in target_rows}
        province = load_province()
        wards, ward_geoms = load_wards()
        cache = load_cache()

        if args.prune_stale_failed:
            stale_keys = [
                k for k, v in cache["results"].items()
                if isinstance(v, dict) and v.get("provider") == "wemap_v2" and v.get("status") == "failed"
            ]
            for k in stale_keys:
                cache["results"].pop(k, None)
            if stale_keys:
                save_cache(cache)
                print(f"Đã dọn {len(stale_keys)} mục failed cũ trong cache.")

        viewbox = None
        if args.use_viewbox:
            min_lon, min_lat, max_lon, max_lat = province.bounds
            viewbox = f"{min_lon},{max_lat},{max_lon},{min_lat}"

        session = requests.Session()
        limiter = RateLimiter(REQUEST_INTERVAL_SECONDS)

        counts = {"exact": 0, "approximate": 0, "manual": 0, "failed": 0}
        providers: dict[str, int] = {"wemap_v2": 0, "documented_fallback": 0}
        in_ward_count = 0
        processed_features: dict[str, dict[str, Any]] = {}
        processed_reviews: dict[str, dict[str, Any]] = {}

        print(f"Input: {len(target_rows)} công ty (CSV hiện có {len(rows_all)})")
        print(f"Endpoint: {endpoint}")
        print(f"Chế độ: {'cached-only (offline)' if args.cached_only else 'WeMap v2 API (?key=...)'}")
        print(f"Viewbox: {'bật (bounded=1)' if viewbox else 'tắt (khớp probe HTTP 200)'}")

        for row in target_rows:
            cid = row["company_id"]
            primary_query = (row.get("address_current_admin") or row.get("address") or "").strip()
            live_key = api_cache_key(endpoint, primary_query, args.use_viewbox)
            cached_live = cache["results"].get(live_key)
            fallback = cache["results"].get(legacy_fallback_key(endpoint, row))

            if (
                cached_live
                and cached_live.get("status") in VALID_EXPORT_STATUSES
                and not cached_result_matches_row(cached_live, row, province, ward_geoms)
            ):
                print(f"[{cid}] Bỏ cache cũ: không khớp địa chỉ hoặc sai polygon xã/phường; sẽ truy vấn lại")

            if (
                cached_live
                and cached_live.get("status") in VALID_EXPORT_STATUSES
                and cached_result_matches_row(cached_live, row, province, ward_geoms)
            ):
                print(f"[{cid}] Dùng cache đã qua kiểm tra địa danh/xã ({cached_live.get('status')})")
                result = dict(cached_live)
            elif args.cached_only:
                if fallback and fallback.get("status") in VALID_EXPORT_STATUSES:
                    print(f"[{cid}] Cached-only: dùng fallback ({fallback.get('status')})")
                    result = dict(fallback)
                else:
                    print(f"[{cid}] Cached-only: không có kết quả hợp lệ trong cache")
                    result = {"status": "failed", "provider": "none", "reason": "cache_miss"}
            elif cached_live and cached_live.get("status") == "failed" and not args.retry_failed:
                print(f"[{cid}] Cache WeMap đang failed; giữ fallback. Dùng --retry-failed để gọi lại.")
                result = (
                    dict(fallback)
                    if fallback and fallback.get("status") in VALID_EXPORT_STATUSES
                    else dict(cached_live)
                )
            else:
                print(f"[{cid}] Gọi WeMap: {row['name'][:65]}")
                result, api_success, should_cache = resolve_from_api(
                    row, session, limiter, endpoint, api_key, province, ward_geoms, viewbox
                )
                if should_cache:
                    cache["results"][live_key] = result
                    save_cache(cache)
                if not api_success and fallback and fallback.get("status") in VALID_EXPORT_STATUSES:
                    print(f"  -> WeMap chưa khớp ({result.get('reason')}); giữ fallback approximate")
                    result = dict(fallback)

            status = result.get("status", "failed")
            counts[status] = counts.get(status, 0) + 1
            provider = result.get("provider", "unknown")
            providers[provider] = providers.get(provider, 0) + 1

            feat, rev = build_feature_and_review(row, result, province, wards, ward_geoms)
            if feat and rev:
                processed_features[cid] = feat
                processed_reviews[cid] = rev
                if feat["properties"].get("coordinate_checked_in_ward_polygon"):
                    in_ward_count += 1
            else:
                print(f"  -> Bỏ khỏi companies.geojson: {result.get('reason', 'không có tọa độ trong tỉnh')}")

        # Preserve existing features for rows outside --limit, then sort in CSV order
        old_by_id: dict[str, dict[str, Any]] = {}
        if OUTPUT_FILE.exists():
            try:
                previous = json.loads(OUTPUT_FILE.read_text(encoding="utf-8-sig"))
                for feat in previous.get("features", []):
                    old_id = (feat.get("properties") or {}).get("company_id")
                    if old_id and old_id not in target_ids:
                        old_by_id[old_id] = feat
            except (OSError, json.JSONDecodeError, AttributeError):
                print("WARNING: companies.geojson cũ không đọc được; chỉ ghi các dòng lần này.")

        merged_features: list[dict[str, Any]] = []
        merged_reviews: list[dict[str, Any]] = []
        for row in rows_all:
            cid = row["company_id"]
            if cid in processed_features:
                merged_features.append(processed_features[cid])
                merged_reviews.append(processed_reviews[cid])
            elif cid in old_by_id:
                merged_features.append(old_by_id[cid])

        if not merged_features:
            print("Không có feature hợp lệ; không ghi đè companies.geojson.", file=sys.stderr)
            return 4

        OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT_FILE.write_text(
            json.dumps(
                {"type": "FeatureCollection", "name": "companies", "features": merged_features},
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
        if len(target_rows) == len(rows_all) and merged_reviews:
            write_review_csv(merged_reviews)

        print("\nKẾT QUẢ T017")
        print(f"Tổng features trong companies.geojson: {len(merged_features)} (giữ đúng thứ tự CSV)")
        print(f"Đã xử lý lượt này: {len(processed_features)}/{len(target_rows)} | Nằm trong polygon xã/phường: {in_ward_count}/{len(processed_features)}")
        print("Trạng thái: " + ", ".join(f"{k}={v}" for k, v in counts.items()))
        print("Nguồn tọa độ: " + ", ".join(f"{k}={v}" for k, v in providers.items()))
        print(f"Cache: {CACHE_FILE.relative_to(ROOT)}")
        print(f"Output: {OUTPUT_FILE.relative_to(ROOT)}")
        if len(target_rows) == len(rows_all) and merged_reviews:
            print(f"Review CSV: {REVIEW_FILE.relative_to(ROOT)}")
        print("Bước tiếp theo: python scripts/check_data.py --partial")
        return 0
    except Exception as exc:
        print(f"ERROR: {sanitize_text(str(exc), api_key)}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())