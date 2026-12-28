#!/usr/bin/env python3
"""Print T057 statistics from the current processed GeoJSON and source CSV."""
from __future__ import annotations
import csv
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROCESSED = ROOT / "data" / "processed"
COMPANY_CSV = ROOT / "data" / "raw" / "companies" / "companies.csv"


def load_geojson(name: str) -> list[dict]:
    path = PROCESSED / f"{name}.geojson"
    with path.open("r", encoding="utf-8-sig") as handle:
        data = json.load(handle)
    if data.get("type") != "FeatureCollection":
        raise ValueError(f"{path} không phải FeatureCollection")
    return data.get("features", [])


def main() -> int:
    roads = load_geojson("roads")
    pois = load_geojson("pois")
    companies = load_geojson("companies")
    with COMPANY_CSV.open("r", encoding="utf-8-sig", newline="") as handle:
        source_rows = list(csv.DictReader(handle))

    road_props = [f.get("properties") or {} for f in roads]
    alley_count = sum(1 for p in road_props if p.get("is_alley") is True)
    non_alley_count = sum(1 for p in road_props if p.get("is_alley") is False)
    alley_ratio = alley_count / len(roads) * 100 if roads else 0.0

    source_ids = {r.get("company_id", "").strip() for r in source_rows if r.get("company_id", "").strip()}
    company_props = [f.get("properties") or {} for f in companies]
    geo_ids = {p.get("company_id", "").strip() for p in company_props if p.get("company_id", "").strip()}
    missing_ids = sorted(source_ids - geo_ids)
    statuses = Counter(p.get("geocode_status", "unknown") for p in company_props)
    coverage = len(geo_ids & source_ids) / len(source_ids) * 100 if source_ids else 0.0

    print("T057 – THỐNG KÊ DỮ LIỆU ĐỘNG")
    print(f"Roads: {len(roads):,} features")
    print(f"  is_alley=true: {alley_count:,} ({alley_ratio:.2f}%)")
    print(f"  is_alley=false: {non_alley_count:,} ({(100-alley_ratio):.2f}%)")
    print(f"PoI: {len(pois):,} features")
    print(f"Companies CSV: {len(source_rows):,} hồ sơ nguồn")
    print(f"Companies GeoJSON: {len(companies):,} features")
    print(f"Geocode coverage: {len(geo_ids & source_ids)}/{len(source_ids)} ({coverage:.2f}%)")
    print("Geocode status in GeoJSON:")
    for status, count in sorted(statuses.items()):
        print(f"  {status}: {count}")
    print(f"Chưa có feature: {len(missing_ids)}")
    if missing_ids:
        print("  IDs: " + ", ".join(missing_ids))

    # Fail only on structural mismatches, not on legitimate partial geocoding.
    if len(source_ids) != len(source_rows):
        print("WARNING: company_id nguồn bị trùng hoặc rỗng.")
        return 2
    if len(geo_ids) != len(companies):
        print("WARNING: company_id trong GeoJSON bị trùng hoặc rỗng.")
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
