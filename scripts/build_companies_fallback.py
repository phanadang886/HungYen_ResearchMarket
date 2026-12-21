#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build companies.geojson using documented approximate place/road anchors.

This is a transparent fallback because the project's WeMap v2 endpoint has
consistently responded 401 ("Thiếu API key") to the authentication forms tested.
It does NOT claim that any company premise was geocoded exactly by WeMap.

Run from project root:
    python scripts/build_companies_fallback.py

Requires: pandas, shapely (already listed in scripts/requirements.txt).
"""
from __future__ import annotations

import csv
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from shapely.geometry import Point, shape
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "data/raw/companies/companies.csv"
WARDS_PATH = ROOT / "data/processed/wards.geojson"
ROADS_PATH = ROOT / "data/processed/roads.geojson"
OUT_GEOJSON = ROOT / "data/processed/companies.geojson"
OUT_REVIEW = ROOT / "data/processed/companies_geocode_review.csv"
CACHE_FILE = ROOT / "data/raw/companies/geocode_cache.json"

GAZETTEER_URL = (
    "https://luatvietnam.vn/tai-nguyen/"
    "thong-tu-10-2019-tt-btnmt-danh-muc-dia-danh-dan-cu-phuc-vu-viec-lap-ban-do-tinh-hung-yen-175111-d1.html"
)
COMPANY_DB_URL = "https://hungyenbusiness.gov.vn/wggUgjkjgkgjg-0-255.aspx"

# Verified 2025 ward codes from the project's wards.geojson and Resolution
# 1666/NQ-UBTVQH15. Coordinates below are place/hamlet centroids or landmarks,
# not verified company-building entrances.
# Decimal coordinates are [longitude, latitude] in WGS84.
STATIC_POINTS: dict[str, dict[str, Any]] = {
    "cty_001": {
        "ward_code": "12004", "ward_name": "Xã Như Quỳnh",
        "lon": 105 + 58 / 60 + 44 / 3600, "lat": 20 + 59 / 60 + 2 / 3600,
        "precision": "town_centre", "method": "official_gazetteer_place_point",
        "coordinate_source": "Thông tư 10/2019/TT-BTNMT – phố Như Quỳnh",
        "coordinate_source_url": GAZETTEER_URL,
        "note": "Tọa độ đại diện phố Như Quỳnh; không xác định chính xác số nhà 51.",
        "industry_code": "4669", "industry_name": "Bán buôn chuyên doanh khác chưa được phân vào đâu",
        "sector": "Thương mại", "sector_source_url": "https://hungyenbusiness.gov.vn/xbzYfwUdwkVgxUfxszsVeUYVUgfdgVjdYg-0-258.aspx",
    },
    "cty_002": {
        "ward_code": "12004", "ward_name": "Xã Như Quỳnh",
        "lon": 105 + 59 / 60 + 59 / 3600, "lat": 20 + 58 / 60 + 54 / 3600,
        "precision": "hamlet_centre", "method": "official_gazetteer_place_point",
        "coordinate_source": "Thông tư 10/2019/TT-BTNMT – thôn Hành Lạc",
        "coordinate_source_url": GAZETTEER_URL,
        "note": "Tọa độ đại diện thôn Hành Lạc; không xác định chính xác cơ sở doanh nghiệp.",
        "industry_code": "3811", "industry_name": "Thu gom rác thải không độc hại",
        "sector": "Môi trường", "sector_source_url": "https://hungyenbusiness.gov.vn/zzYxzjxdaYVYxxedafkadfeVzsewUzVdYjz-0-258.aspx",
    },
    "cty_003": {
        "ward_code": "12064", "ward_name": "Xã Nguyễn Văn Linh",
        "lon": 106.058137, "lat": 20.923131,
        "precision": "hamlet_landmark", "method": "public_landmark_proxy",
        "coordinate_source": "Long Châu – Thôn Ông Hảo (điểm mốc trong cùng thôn)",
        "coordinate_source_url": "https://places.vn/dia-diem/long-chau-thon-ong-hao-xa-nguyen-van-linh-tinh-hung-yen",
        "note": "Điểm mốc công khai trong thôn Ông Hảo, KHÔNG phải tọa độ trụ sở Công ty Mai Hát; cần kiểm tra thủ công.",
        "industry_code": "5510", "industry_name": "Dịch vụ lưu trú ngắn ngày",
        "sector": "Dịch vụ lưu trú", "sector_source_url": "https://thuvienphapluat.vn/ma-so-thue/doanh-nghiep-tu-nhan-san-xuat-va-dich-vu-thuong-mai-mai-hat-mst-0900885228.html",
    },
    "cty_004": {
        "ward_code": "12103", "ward_name": "Phường Mỹ Hào",
        "lon": 106 + 2 / 60 + 31 / 3600, "lat": 20 + 56 / 60 + 22 / 3600,
        "precision": "neighbourhood_centre", "method": "official_gazetteer_place_point",
        "coordinate_source": "Thông tư 10/2019/TT-BTNMT – tổ dân phố Phố Bần",
        "coordinate_source_url": GAZETTEER_URL,
        "note": "Tọa độ đại diện tổ dân phố Phố Bần; không xác định chính xác số nhà 114.",
        "industry_code": "4662", "industry_name": "Bán buôn kim loại và quặng kim loại",
        "sector": "Thương mại", "sector_source_url": "https://hungyenbusiness.gov.vn/akxgegfdgdffxzdzseVdcVVsfkcVYxazjzj-0-258.aspx",
    },
    "cty_006": {
        "ward_code": "12133", "ward_name": "Phường Đường Hào",
        "lon": 106 + 6 / 60 + 32 / 3600, "lat": 20 + 54 / 60 + 38 / 3600,
        "precision": "hamlet_centre", "method": "official_gazetteer_place_point",
        "coordinate_source": "Thông tư 10/2019/TT-BTNMT – thôn Xuân Đào",
        "coordinate_source_url": GAZETTEER_URL,
        "note": "Tọa độ thôn Xuân Đào theo địa danh cũ; nguồn đăng ký khác ghi địa chỉ mới tại phường Mỹ Hào. Cần rà soát chênh lệch địa chỉ trước khi dùng.",
        "registry_status_note": "Nguồn cập nhật doanh nghiệp ghi địa chỉ mới tại Lô 360, 361 Vạn Thuận Phát, đường Tô Ngọc Vân, phường Mỹ Hào; tọa độ trong file này chỉ đại diện địa chỉ cũ ở thôn Xuân Đào.",
        "registry_status_source_url": "https://thuvienphapluat.vn/ma-so-thue/cong-ty-cp-dich-vu-bao-ve-nhat-long-viet-nam-mst-0900881992.html",
        "industry_code": "80100", "industry_name": "Hoạt động bảo vệ tư nhân",
        "sector": "Dịch vụ bảo vệ", "sector_source_url": "https://thuvienphapluat.vn/ma-so-thue/cong-ty-cp-dich-vu-bao-ve-nhat-long-viet-nam-mst-0900881992.html",
    },
    "cty_007": {
        "ward_code": "12073", "ward_name": "Xã Yên Mỹ",
        "lon": 106 + 1 / 60 + 42 / 3600, "lat": 20 + 52 / 60 + 25 / 3600,
        "precision": "hamlet_centre", "method": "official_gazetteer_place_point",
        "coordinate_source": "Thông tư 10/2019/TT-BTNMT – thôn Đạo Khê",
        "coordinate_source_url": GAZETTEER_URL,
        "note": "Tọa độ đại diện thôn Đạo Khê; không xác định chính xác cơ sở doanh nghiệp.",
        "industry_code": "4663", "industry_name": "Bán buôn vật liệu, thiết bị lắp đặt khác trong xây dựng",
        "sector": "Thương mại", "sector_source_url": "https://thuvienphapluat.vn/ma-so-thue/cong-ty-tnhh-xuat-nhap-khau-toan-cau-hung-yen-mst-0900881209.html",
    },
    "cty_008": {
        "ward_code": "12364", "ward_name": "Xã Tiên Lữ",
        "lon": 106 + 8 / 60 + 55 / 3600, "lat": 20 + 39 / 60 + 52 / 3600,
        "precision": "hamlet_centre", "method": "official_gazetteer_place_point",
        "coordinate_source": "Thông tư 10/2019/TT-BTNMT – thôn Thụy Lôi",
        "coordinate_source_url": GAZETTEER_URL,
        "note": "Tọa độ đại diện thôn Thụy Lôi; địa chỉ nguồn có thêm Đội 2 nhưng chưa xác định đúng vị trí đội.",
        "industry_code": "1010", "industry_name": "Chế biến, bảo quản thịt và các sản phẩm từ thịt",
        "sector": "Sản xuất", "sector_source_url": "https://hungyenbusiness.gov.vn/fcjkgazzwdgVxkVfbUaVkssVxeeVdVUVjww-0-258.aspx",
    },
    "cty_010": {
        "ward_code": "12205", "ward_name": "Xã Khoái Châu",
        "lon": 105 + 57 / 60 + 54 / 3600, "lat": 20 + 48 / 60 + 45 / 3600,
        "precision": "hamlet_centre", "method": "official_gazetteer_place_point",
        "coordinate_source": "Thông tư 10/2019/TT-BTNMT – thôn Cẩm Bối",
        "coordinate_source_url": GAZETTEER_URL,
        "note": "Tọa độ đại diện thôn Cẩm Bối; không xác định chính xác trụ sở doanh nghiệp.",
        "industry_code": "4511", "industry_name": "Bán buôn ô tô và xe có động cơ khác",
        "sector": "Thương mại", "sector_source_url": "https://hungyenbusiness.gov.vn/wxVgeewwdbakxxYebUfebdbgaVwjjkgVkzw-0-258.aspx",
    },
}

# Current administrative units created under Resolution 1666/NQ-UBTVQH15.
CURRENT_ADDRESS_REPLACEMENTS = {
    "cty_001": ("Thị trấn Như Quỳnh, Huyện Văn Lâm", "Xã Như Quỳnh"),
    "cty_002": ("Thị trấn Như Quỳnh, Huyện Văn Lâm", "Xã Như Quỳnh"),
    "cty_003": ("Xã Liêu Xá, Huyện Yên Mỹ", "Xã Nguyễn Văn Linh"),
    "cty_004": ("Thị trấn Bần Yên Nhân, Huyện Mỹ Hào", "Phường Mỹ Hào"),
    "cty_005": ("Phường Hiến Nam, Thành phố Hưng yên", "Phường Phố Hiến"),
    "cty_006": ("Xã Xuân Dục, Huyện Mỹ Hào", "Phường Đường Hào"),
    "cty_007": ("Xã Trung Hưng, Huyện Yên Mỹ", "Xã Yên Mỹ"),
    "cty_008": ("Xã Thụy Lôi, Huyện Tiên Lữ", "Xã Tiên Lữ"),
    "cty_009": ("Phường Hiến Nam, Thành phố Hưng yên", "Phường Phố Hiến"),
    "cty_010": ("Xã Liên Khê, Huyện Khoái Châu", "Xã Khoái Châu"),
}

# Road-centre fallbacks derived from the project's own roads.geojson (OSM data).
ROAD_POINTS = {
    "cty_005": {
        "name": "Đường Tô Hiệu", "ward_code": "11953", "ward_name": "Phường Phố Hiến",
        "osm_ids": ["way/628330883", "way/998060180", "way/1106510940", "way/1462477399", "way/1592808447"],
        "precision": "street_centre", "method": "osm_named_road_midpoint",
        "coordinate_source": "roads.geojson của project (OpenStreetMap) – Đường Tô Hiệu",
        "coordinate_source_url": "https://www.openstreetmap.org/way/628330883",
        "note": "Trung điểm tuyến Đường Tô Hiệu trong roads.geojson; KHÔNG phải tọa độ số nhà 279.",
        "industry_code": "4663", "industry_name": "Bán buôn vật liệu, thiết bị lắp đặt khác trong xây dựng",
        "sector": "Thương mại", "sector_source_url": "https://infodoanhnghiep.com/thong-tin/Cong-Ty-TNHH-Toan-Cau-Chien-Viet-79658.html",
    },
    "cty_009": {
        "name": "Đường Chùa Đông", "ward_code": "11953", "ward_name": "Phường Phố Hiến",
        "osm_ids": ["way/628326078"],
        "precision": "street_segment_centre", "method": "osm_named_road_segment_midpoint",
        "coordinate_source": "roads.geojson của project (OpenStreetMap) – Đường Chùa Đông",
        "coordinate_source_url": "https://www.openstreetmap.org/way/628326078",
        "note": "Trung điểm một đoạn đường Chùa Đông; KHÔNG phải tọa độ số nhà 32.",
        "registry_status_note": "Nguồn doanh nghiệp.vn ghi nhận trạng thái giải thể ngày 13/11/2026; giữ bản ghi để phản ánh nguồn gốc danh sách, không mặc định doanh nghiệp còn hoạt động.",
        "registry_status_source_url": "https://doanhnghiep.vn/dn/0900872589",
        "industry_code": "F", "industry_name": "Xây dựng công trình kỹ thuật dân dụng khác",
        "sector": "Xây dựng", "sector_source_url": "https://infodoanhnghiep.com/thong-tin/Cong-Ty-TNHH-Hoang-Bich-Hung-Yen-72589.html",
    },
}


def load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8-sig") as f:
        return json.load(f)


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def address_current(company_id: str, address: str) -> str:
    old_new = CURRENT_ADDRESS_REPLACEMENTS.get(company_id)
    if not old_new:
        return address
    old, new = old_new
    return address.replace(old, new)


def build_road_point(road_data: dict[str, Any], config: dict[str, Any], ward_geom: Any) -> tuple[float, float, list[str]]:
    wanted = set(config["osm_ids"])
    geoms = []
    found = []
    for feature in road_data.get("features", []):
        props = feature.get("properties", {})
        osm_id = props.get("osm_id")
        if osm_id in wanted:
            geom = shape(feature["geometry"])
            if not ward_geom.intersects(geom):
                raise ValueError(f"OSM road {osm_id} not inside/intersecting ward polygon")
            geoms.append(geom)
            found.append(osm_id)
    missing = wanted.difference(found)
    if missing:
        raise ValueError(f"Missing OSM ids in roads.geojson: {sorted(missing)}")
    unioned = unary_union(geoms)
    merged = linemerge(unioned) if unioned.geom_type in ("MultiLineString", "GeometryCollection") else unioned
    if merged.geom_type == "LineString":
        point = merged.interpolate(0.5, normalized=True)
    elif merged.geom_type == "MultiLineString":
        longest = max(merged.geoms, key=lambda g: g.length)
        point = longest.interpolate(0.5, normalized=True)
    else:
        raise ValueError(f"Unexpected road geometry: {merged.geom_type}")
    if not ward_geom.covers(point):
        # If merged route's midpoint lies just outside ward, use longest segment
        # midpoint that remains inside the correct ward.
        lines = list(merged.geoms) if merged.geom_type == "MultiLineString" else [merged]
        candidates = []
        for line in lines:
            p = line.interpolate(0.5, normalized=True)
            if ward_geom.covers(p):
                candidates.append((line.length, p))
        if not candidates:
            raise ValueError("No midpoint of selected OSM road segments lies inside ward")
        point = max(candidates, key=lambda x: x[0])[1]
    return float(point.x), float(point.y), found


def cache_key(endpoint: str, query: str) -> str:
    raw = f"{endpoint}\n{query.strip().casefold()}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def write_fallback_cache(companies: list[dict[str, str]], review_rows: list[dict[str, Any]]) -> None:
    """Write cache entries compatible with geocode_companies.py, clearly labelled as fallback."""
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    if CACHE_FILE.exists():
        try:
            cache = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
            if not isinstance(cache, dict):
                raise ValueError("cache root must be object")
            cache.setdefault("results", {})
        except (OSError, json.JSONDecodeError, ValueError) as exc:
            raise RuntimeError(f"Cannot load existing cache {CACHE_FILE}: {exc}") from exc
    else:
        cache = {"results": {}}

    review_by_id = {row["company_id"]: row for row in review_rows}
    endpoint = "https://apis.wemap.asia/v2/geocode-2/search"
    now = datetime.now(timezone.utc).isoformat()
    for company in companies:
        cid = company["company_id"].strip()
        review = review_by_id[cid]
        query = f"{company.get('address', '').strip()}, Hưng Yên, Việt Nam"
        key = cache_key(endpoint, query)
        existing = cache["results"].get(key)
        # Do not overwrite an existing exact/manual result from a real provider.
        if existing and existing.get("status") in {"exact", "manual"} and existing.get("provider") != "documented_fallback":
            continue
        cache["results"][key] = {
            "status": "approximate",
            "longitude": float(review["longitude"]),
            "latitude": float(review["latitude"]),
            "matched_address": review["coordinate_source"],
            "query": query,
            "updated_at": now,
            "provider": "documented_fallback",
            "coordinate_method": review["coordinate_method"],
            "coordinate_source_url": review["coordinate_source_url"],
            "coordinate_note": review["coordinate_note"],
        }
    cache["updated_at"] = now
    cache["provider_note"] = (
        "Contains transparent approximate fallback entries; these are NOT successful WeMap API responses. "
        "Entries are labelled provider=documented_fallback. Replace with genuine WeMap result only after API authentication is resolved."
    )
    CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")


def main() -> int:
    for path in (CSV_PATH, WARDS_PATH, ROADS_PATH):
        if not path.exists():
            raise FileNotFoundError(f"Required project file not found: {path}")

    companies = read_csv(CSV_PATH)
    ward_data = load_json(WARDS_PATH)
    road_data = load_json(ROADS_PATH)

    ward_features = ward_data.get("features", [])
    wards = {str(f["properties"].get("ward_code")): f for f in ward_features}
    ward_geoms = {code: shape(f["geometry"]) for code, f in wards.items()}

    features = []
    review_rows = []
    missing_config = []
    seen_ids = set()

    for row in companies:
        cid = row.get("company_id", "").strip()
        if not cid:
            continue
        if cid in seen_ids:
            raise ValueError(f"Duplicate company_id in CSV: {cid}")
        seen_ids.add(cid)

        cfg: dict[str, Any] = {}
        if cid in STATIC_POINTS:
            cfg = dict(STATIC_POINTS[cid])
            osm_ids: list[str] = []
            lon, lat = cfg["lon"], cfg["lat"]
        elif cid in ROAD_POINTS:
            cfg = dict(ROAD_POINTS[cid])
            ward_code = cfg["ward_code"]
            lon, lat, osm_ids = build_road_point(road_data, cfg, ward_geoms[ward_code])
        else:
            missing_config.append(cid)
            continue

        ward_code = str(cfg["ward_code"])
        if ward_code not in wards:
            raise ValueError(f"Ward code {ward_code} for {cid} is absent from wards.geojson")
        point = Point(lon, lat)
        if not ward_geoms[ward_code].covers(point):
            raise ValueError(
                f"Coordinate for {cid} ({lon:.8f},{lat:.8f}) lies outside {cfg['ward_name']} ({ward_code})"
            )

        current_address = address_current(cid, row.get("address", ""))
        sector = cfg.get("sector", "Khác")
        source = row.get("source", "").strip() or "Không rõ nguồn"

        properties = {
            "company_id": cid,
            "name": row.get("name", "").strip(),
            "tax_code": row.get("tax_code", "").strip(),
            "sector": sector,
            "address": current_address,
            "ward_code": ward_code,
            "geocode_status": "approximate",
            "source": source,
            "source_url": row.get("source_url", "").strip() or COMPANY_DB_URL,
            "address_original": row.get("address", "").strip(),
            "ward_name": cfg["ward_name"],
            "geocode_precision": cfg["precision"],
            "coordinate_method": cfg["method"],
            "coordinate_source": cfg["coordinate_source"],
            "coordinate_source_url": cfg["coordinate_source_url"],
            "coordinate_note": cfg["note"],
            "industry_code": cfg.get("industry_code", ""),
            "industry_name": cfg.get("industry_name", ""),
            "sector_source_url": cfg.get("sector_source_url", ""),
            "coordinate_checked_in_ward_polygon": True,
            "registry_status_note": cfg.get("registry_status_note", "Chưa xác minh trạng thái hoạt động trong đợt T017."),
            "registry_status_source_url": cfg.get("registry_status_source_url", ""),
        }
        if osm_ids:
            properties["osm_way_ids"] = ";".join(osm_ids)

        features.append({
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [round(lon, 8), round(lat, 8)]},
            "properties": properties,
        })

        review_rows.append({
            "company_id": cid,
            "name": properties["name"],
            "tax_code": properties["tax_code"],
            "sector": sector,
            "industry_code": properties["industry_code"],
            "industry_name": properties["industry_name"],
            "address_original": properties["address_original"],
            "address_current_admin": current_address,
            "ward_code": ward_code,
            "ward_name": cfg["ward_name"],
            "longitude": round(lon, 8),
            "latitude": round(lat, 8),
            "geocode_status": "approximate",
            "geocode_precision": cfg["precision"],
            "coordinate_method": cfg["method"],
            "coordinate_source": cfg["coordinate_source"],
            "coordinate_source_url": cfg["coordinate_source_url"],
            "coordinate_note": cfg["note"],
            "industry_source_url": cfg.get("sector_source_url", ""),
            "point_inside_current_ward": True,
            "registry_status_note": cfg.get("registry_status_note", "Chưa xác minh trạng thái hoạt động trong đợt T017."),
            "registry_status_source_url": cfg.get("registry_status_source_url", ""),
        })

    if missing_config:
        raise ValueError(f"No fallback coordinate configuration for companies: {missing_config}")
    if len(features) != len(companies):
        raise ValueError(f"Input rows={len(companies)} but generated features={len(features)}")

    geojson = {
        "type": "FeatureCollection",
        "name": "companies",
        "features": features,
    }
    OUT_GEOJSON.parent.mkdir(parents=True, exist_ok=True)
    with OUT_GEOJSON.open("w", encoding="utf-8") as f:
        json.dump(geojson, f, ensure_ascii=False, indent=2)

    OUT_REVIEW.parent.mkdir(parents=True, exist_ok=True)
    with OUT_REVIEW.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(review_rows[0].keys()))
        writer.writeheader()
        writer.writerows(review_rows)

    write_fallback_cache(companies, review_rows)

    print(f"Input companies: {len(companies)}")
    print(f"GeoJSON features written: {len(features)}")
    print(f"All points inside current ward polygons: {all(r['point_inside_current_ward'] for r in review_rows)}")
    print("Geocode status: approximate (not WeMap exact geocoding)")
    print(f"Output: {OUT_GEOJSON.relative_to(ROOT)}")
    print(f"Review: {OUT_REVIEW.relative_to(ROOT)}")
    print(f"Fallback cache: {CACHE_FILE.relative_to(ROOT)} (not a WeMap API response cache)")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise SystemExit(1)
