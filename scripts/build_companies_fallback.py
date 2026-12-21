#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build T017 companies draft from cached, documented approximate locations.

This script NEVER calls WeMap. It builds only from the project's existing
place/OSM anchors and current ward polygon representative points. All results
are labelled approximate and include provenance notes.

Run from project root:
    python scripts/build_companies_fallback.py
"""
from __future__ import annotations
import csv, hashlib, json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from shapely.geometry import Point, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / 'data/raw/companies/companies.csv'
WARDS_PATH = ROOT / 'data/processed/wards.geojson'
PROVINCE_PATH = ROOT / 'data/processed/province.geojson'
CACHE_PATH = ROOT / 'data/raw/companies/geocode_cache.json'
GEOJSON_PATH = ROOT / 'data/processed/companies.geojson'
REVIEW_PATH = ROOT / 'data/processed/companies_geocode_review.csv'
ENDPOINT = 'https://apis.wemap.asia/v2/geocode-2/search'


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding='utf-8-sig'))


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open('r', encoding='utf-8-sig', newline='') as f:
        return [{k: (v or '').strip() for k, v in r.items()} for r in csv.DictReader(f)]


def cache_key(query: str) -> str:
    return hashlib.sha256(f'{ENDPOINT}\n{query.strip().casefold()}'.encode('utf-8')).hexdigest()


def main() -> int:
    for p in (CSV_PATH, WARDS_PATH, PROVINCE_PATH, CACHE_PATH):
        if not p.exists():
            raise FileNotFoundError(p)
    companies = read_csv(CSV_PATH)
    wards_data = read_json(WARDS_PATH)
    province_data = read_json(PROVINCE_PATH)
    cache = read_json(CACHE_PATH)
    cache_results = cache.get('results', {})

    ward_features = wards_data.get('features', [])
    wards = {str(f['properties']['ward_code']): f for f in ward_features}
    ward_geoms = {code: shape(f['geometry']) for code, f in wards.items()}
    province = unary_union([shape(f['geometry']) for f in province_data.get('features', [])])

    features: list[dict[str, Any]] = []
    review_rows: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    missing_cache: list[str] = []
    outside: list[str] = []

    for row in companies:
        cid = row.get('company_id', '')
        if not cid or cid in seen_ids:
            raise ValueError(f'company_id thiếu hoặc trùng: {cid!r}')
        seen_ids.add(cid)
        query = f"{row.get('address', '')}, Hưng Yên, Việt Nam"
        cached = cache_results.get(cache_key(query))
        if not cached:
            missing_cache.append(cid)
            continue
        if cached.get('status') not in {'exact', 'approximate', 'manual'}:
            raise ValueError(f'{cid}: cache status không hợp lệ: {cached.get("status")}')
        lon, lat = float(cached['longitude']), float(cached['latitude'])
        point = Point(lon, lat)
        if not province.covers(point):
            outside.append(cid)
            continue
        ward_code = str(row.get('ward_code') or '')
        if not ward_code or ward_code not in ward_geoms:
            raise ValueError(f'{cid}: ward_code thiếu/không có trong wards.geojson: {ward_code}')
        if not ward_geoms[ward_code].covers(point):
            raise ValueError(f'{cid}: point không nằm trong polygon {ward_code} ({row.get("ward_name", "")})')

        current_address = row.get('address_current_admin') or row.get('address')
        source = row.get('source') or ''
        props = {
            'company_id': cid,
            'name': row.get('name', ''),
            'tax_code': row.get('tax_code', ''),
            'sector': row.get('sector', ''),
            'address': current_address,
            'ward_code': ward_code,
            'geocode_status': cached.get('status', 'approximate'),
            'source': source,
            'source_url': row.get('source_url', ''),
            'address_original': row.get('address_original') or row.get('address', ''),
            'ward_name': row.get('ward_name') or wards[ward_code]['properties']['name'],
            'geocode_precision': cached.get('geocode_precision', 'ward_or_place_level'),
            'coordinate_method': cached.get('coordinate_method', 'documented_fallback'),
            'coordinate_source': cached.get('matched_address', ''),
            'coordinate_source_url': cached.get('coordinate_source_url', ''),
            'coordinate_note': cached.get('coordinate_note', ''),
            'coordinate_checked_in_ward_polygon': True,
            'provider': cached.get('provider', 'documented_fallback'),
            'registry_status_note': row.get('status_note') or 'Tình trạng hoạt động chưa được xác minh độc lập trong T017.',
        }
        features.append({'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [lon, lat]}, 'properties': props})

        review_rows.append({
            'company_id': cid,
            'name': row.get('name', ''),
            'tax_code': row.get('tax_code', ''),
            'sector': row.get('sector', ''),
            'industry_code': row.get('industry_code', ''),
            'industry_name': row.get('industry_name', ''),
            'address_original': row.get('address_original') or row.get('address', ''),
            'address_current_admin': current_address,
            'ward_code': ward_code,
            'ward_name': row.get('ward_name') or wards[ward_code]['properties']['name'],
            'longitude': lon,
            'latitude': lat,
            'geocode_status': cached.get('status', 'approximate'),
            'geocode_precision': cached.get('geocode_precision', 'ward_or_place_level'),
            'coordinate_method': cached.get('coordinate_method', 'documented_fallback'),
            'coordinate_source': cached.get('matched_address', ''),
            'coordinate_source_url': cached.get('coordinate_source_url', ''),
            'coordinate_note': cached.get('coordinate_note', ''),
            'industry_source_url': row.get('industry_source_url', ''),
            'point_inside_current_ward': True,
            'registry_status_note': row.get('status_note') or 'Tình trạng hoạt động chưa được xác minh độc lập trong T017.',
            'registry_status_source_url': row.get('source_url', ''),
        })

    if missing_cache:
        raise RuntimeError('Thiếu cache cho: ' + ', '.join(missing_cache))
    if outside:
        raise RuntimeError('Điểm ngoài ranh giới tỉnh: ' + ', '.join(outside))

    GEOJSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    GEOJSON_PATH.write_text(json.dumps({'type': 'FeatureCollection', 'name': 'companies', 'features': features}, ensure_ascii=False, indent=2), encoding='utf-8')
    REVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    cols = list(review_rows[0].keys()) if review_rows else []
    with REVIEW_PATH.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=cols)
        writer.writeheader(); writer.writerows(review_rows)

    counts = {s: sum(1 for f in features if f['properties']['geocode_status'] == s) for s in ('exact', 'approximate', 'manual', 'failed')}
    print(f'Companies CSV: {len(companies)} rows')
    print(f'Cache matches: {len(features)} / {len(companies)}')
    print(f'Within province and assigned ward: {len(features)} / {len(companies)}')
    print('Statuses: ' + ', '.join(f'{k}={v}' for k, v in counts.items()))
    print(f'Wrote: {GEOJSON_PATH.relative_to(ROOT)}')
    print(f'Wrote: {REVIEW_PATH.relative_to(ROOT)}')
    print('NOTE: documented fallback only; this script does not call WeMap.')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
