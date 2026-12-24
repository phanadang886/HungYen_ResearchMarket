#!/usr/bin/env python3
"""Add documented manual coordinate records for the two remaining T057 failures.

This script does NOT edit the source CSV or companies.geojson directly.
It validates each coordinate against province and assigned ward polygons, backs up
geocode_cache.json, and adds manual results under both live and legacy-fallback
cache keys so geocode_companies.py can export them on the next run.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from shapely.geometry import Point, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
CSV_FILE = ROOT / "data" / "raw" / "companies" / "companies.csv"
CACHE_FILE = ROOT / "data" / "raw" / "companies" / "geocode_cache.json"
PROVINCE_FILE = ROOT / "data" / "processed" / "province.geojson"
WARDS_FILE = ROOT / "data" / "processed" / "wards.geojson"
ENV_FILE = ROOT / "backend" / ".env"
DEFAULT_ENDPOINT = "https://apis.wemap.asia/v2/geocode-2/search"

# Coordinates are WGS84 [longitude, latitude].
# TOTO: coordinate is published by the cited location directory for the same
# branch and address; treated as manual/map-listing precision, not house-level.
# Superlon: estimated point inside the project-marked leased factory footprint
# in the official environmental report's Figure 1.1. The report provides four
# VN-2000/TM-3 105-30 parcel control points; the screenshot was georeferenced
# against those control points and the marked factory area. Approximate only.
MANUAL_POINTS: dict[str, dict[str, Any]] = {
    "cty_153": {
        "name_contains": "TOTO VIỆT NAM",
        "longitude": 106.0860041,
        "latitude": 20.9089510,
        "matched_address": "Lô M7, KCN Thăng Long II, Phùng Chí Kiên/Mỹ Hào, Hưng Yên (điểm bản đồ của chi nhánh TOTO Hưng Yên)",
        "geocode_precision": "map_listing_point_approx",
        "coordinate_method": "manual_from_public_map_directory",
        "coordinate_source_url": "https://sotayvang.com/cong-ty-tnhh-toto-viet-nam-chi-nhanh-hung-yen-phung-chi-kien/",
        "coordinate_note": (
            "Tọa độ đọc từ mục 'Tọa độ' của danh bạ Sổ Tay Vàng cho đúng chi nhánh TOTO Hưng Yên; "
            "chuẩn hóa chuỗi hiển thị 20.908.951, 1.060.860.041 thành lat=20.908951, lon=106.0860041. "
            "Tên chi nhánh và địa chỉ lô M7/M8/N3/RE8 tại KCN Thăng Long II được đối chiếu với "
            "hồ sơ đăng ký và thông báo của Ban Quản lý KCN. Đã kiểm tra điểm nằm trong polygon "
            "Phường Đường Hào. Tọa độ từ danh bạ bản đồ, không phải tọa độ đo đạc địa chính."
        ),
    },
    "cty_162": {
        "name_contains": "SUPERLON VIỆT NAM",
        "longitude": 106.11542,
        "latitude": 20.92314,
        "matched_address": "Nhà xưởng số 2 của Công ty CP Thương mại và Sản xuất 3A, lô CN2-6, KCN Minh Quang, vị trí dự án Superlon Hưng Yên",
        "geocode_precision": "facility_footprint_georeferenced_approx",
        "coordinate_method": "manual_georeference_environmental_report_map",
        "coordinate_source_url": "https://sonnmt.hungyen.gov.vn/ckfinder/userfiles/files/vanban/b%C3%A1o%20c%C3%A1o%20%C4%91%E1%BB%81%20xu%E1%BA%A5t%20GPMT%20Superlon%20tham%20dinh%2030_4.pdf#page=8",
        "coordinate_note": (
            "Tọa độ ước tính tại phần nhà xưởng được đánh dấu 'Vị trí thực hiện dự án' trong Hình 1.1, "
            "trang PDF 8. Georeference ảnh theo bốn mốc ranh giới khu đất Công ty CP Thương mại và "
            "Sản xuất 3A trong Bảng 1.1 (VN-2000/TM-3, kinh tuyến trục 105°30', múi chiếu 3°; "
            "dùng EPSG:9209 để chuyển WGS84). Sai số ảnh-georeference ước tính khoảng 10–20 m; "
            "đây là điểm đại diện bên trong footprint nhà xưởng thuê, không phải tọa độ GNSS/địa chính. "
            "Hồ sơ nêu địa chỉ văn phòng ở Đường Hào nhưng địa điểm thực hiện tại nhà xưởng lô CN2-6 "
            "thuộc Phường Thượng Hồng; kiểm tra polygon theo địa điểm thực hiện và ward_code 12127."
        ),
    },
}


def read_endpoint() -> str:
    endpoint = os.environ.get("WEMAP_API_URL", "").strip()
    if endpoint:
        return endpoint
    if ENV_FILE.exists():
        text = ENV_FILE.read_text(encoding="utf-8-sig", errors="replace")
        match = re.search(r"^\s*WEMAP_API_URL\s*=\s*['\"]?([^'\"\r\n#]+)", text, re.M)
        if match and match.group(1).strip():
            return match.group(1).strip()
    return DEFAULT_ENDPOINT


def sha_key(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def api_cache_key(endpoint: str, query: str) -> str:
    sig = (
        f"{endpoint}|auth=query:key|format=json|limit=5|countrycodes=vn|"
        "lang=vi|addressdetails=1|no-viewbox"
    )
    return sha_key(f"{sig}\n{query.strip().casefold()}")


def legacy_fallback_key(endpoint: str, row: dict[str, str]) -> str:
    old_query = f"{row.get('address_original') or row['address']}, Hưng Yên, Việt Nam"
    return sha_key(f"{endpoint}\n{old_query.strip().casefold()}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="Chỉ kiểm tra, không ghi cache")
    args = parser.parse_args()

    for path in (CSV_FILE, CACHE_FILE, PROVINCE_FILE, WARDS_FILE):
        if not path.exists():
            raise FileNotFoundError(f"Thiếu file bắt buộc: {path.relative_to(ROOT)}")

    with CSV_FILE.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        rows = {row["company_id"]: row for row in reader}

    province_data = json.loads(PROVINCE_FILE.read_text(encoding="utf-8-sig"))
    province_geoms = [shape(ft["geometry"]) for ft in province_data.get("features", []) if ft.get("geometry")]
    if not province_geoms:
        raise ValueError("province.geojson không có geometry")
    province = unary_union(province_geoms)

    wards_data = json.loads(WARDS_FILE.read_text(encoding="utf-8-sig"))
    ward_geoms = {
        str((ft.get("properties") or {}).get("ward_code") or ""): shape(ft["geometry"])
        for ft in wards_data.get("features", [])
        if ft.get("geometry") and (ft.get("properties") or {}).get("ward_code")
    }

    cache = json.loads(CACHE_FILE.read_text(encoding="utf-8-sig"))
    if not isinstance(cache, dict) or not isinstance(cache.get("results"), dict):
        raise ValueError("geocode_cache.json không đúng cấu trúc object/results")

    endpoint = read_endpoint()
    now = datetime.now(timezone.utc).isoformat()
    entries: list[tuple[str, str, dict[str, Any]]] = []

    for cid, point_data in MANUAL_POINTS.items():
        if cid not in rows:
            raise ValueError(f"Không có {cid} trong companies.csv")
        row = rows[cid]
        if point_data["name_contains"].casefold() not in row["name"].casefold():
            raise ValueError(f"Tên tại {cid} không khớp doanh nghiệp dự kiến: {row['name']}")

        lon = float(point_data["longitude"])
        lat = float(point_data["latitude"])
        point = Point(lon, lat)
        ward_code = str(row.get("ward_code") or "").strip()
        if not province.covers(point):
            raise ValueError(f"{cid}: tọa độ nằm ngoài province.geojson: {lon}, {lat}")
        if ward_code not in ward_geoms:
            raise ValueError(f"{cid}: không tìm thấy polygon ward_code={ward_code}")
        if not ward_geoms[ward_code].covers(point):
            raise ValueError(
                f"{cid}: tọa độ không nằm trong polygon {row.get('ward_name')} ({ward_code}); "
                "không ghi cache để tránh gán sai xã/phường"
            )

        result = {
            "status": "manual",
            "provider": "documented_fallback",
            "longitude": lon,
            "latitude": lat,
            "matched_address": point_data["matched_address"],
            "query": row.get("address_current_admin") or row.get("address", ""),
            "geocode_precision": point_data["geocode_precision"],
            "coordinate_method": point_data["coordinate_method"],
            "coordinate_source_url": point_data["coordinate_source_url"],
            "coordinate_note": point_data["coordinate_note"],
            "in_assigned_ward": True,
            "updated_at": now,
        }
        primary_query = (row.get("address_current_admin") or row.get("address") or "").strip()
        entries.append((cid, "live", {"key": api_cache_key(endpoint, primary_query), "value": result}))
        entries.append((cid, "fallback", {"key": legacy_fallback_key(endpoint, row), "value": result}))
        print(
            f"{cid}: {row['ward_name']} ({ward_code}) | lon={lon:.8f}, lat={lat:.8f} "
            "| province=OK | ward=OK"
        )

    print(f"Cache endpoint: {endpoint}")
    print(f"Số cache key sẽ thêm/cập nhật: {len(entries)} (2 key cho mỗi công ty)")
    if args.dry_run:
        print("DRY RUN: không thay đổi geocode_cache.json")
        return 0

    backup = CACHE_FILE.with_name("geocode_cache.before_T057_manual.bak.json")
    if not backup.exists():
        shutil.copy2(CACHE_FILE, backup)
        print(f"Đã sao lưu cache: {backup.relative_to(ROOT)}")

    for _cid, _kind, item in entries:
        cache["results"][item["key"]] = item["value"]
    temp = CACHE_FILE.with_suffix(".json.tmp")
    temp.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(CACHE_FILE)
    print("Đã ghi 2 tọa độ manual có nguồn và đã kiểm tra polygon vào cache.")
    print("Tiếp theo: python scripts/geocode_companies.py --limit 120 --cached-only")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        raise SystemExit(f"ERROR: {exc}")
