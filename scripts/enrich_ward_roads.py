"""Precompute real OSM road access metrics (main vs alley km) per ward.

Reads:
  - data/processed/wards.geojson
  - data/processed/roads.geojson

Writes back into data/processed/wards.geojson:
  - road_main_km (float, 1 decimal)
  - road_alley_km (float, 1 decimal)
  - road_main_ratio (float %, 1 decimal)
"""

from __future__ import annotations

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WARDS_PATH = ROOT / "data" / "processed" / "wards.geojson"
ROADS_PATH = ROOT / "data" / "processed" / "roads.geojson"
EARTH_RADIUS_KM = 6371.0088


def haversine_km(lon1: float, lat1: float, lon2: float, lat2: float) -> float:
    rlat1, rlat2 = math.radians(lat1), math.radians(lat2)
    dlat = rlat2 - rlat1
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(rlat1) * math.cos(rlat2) * math.sin(dlon / 2) ** 2
    )
    return 2 * EARTH_RADIUS_KM * math.asin(min(1.0, math.sqrt(a)))


def line_length_km(coords: list) -> float:
    total = 0.0
    for i in range(1, len(coords)):
        total += haversine_km(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1])
    return total


def point_in_ring(lng: float, lat: float, ring: list) -> bool:
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > lat) != (yj > lat) and lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def point_in_geom(lng: float, lat: float, geom: dict) -> bool:
    gtype = geom.get("type")
    polys = [geom["coordinates"]] if gtype == "Polygon" else (geom.get("coordinates") if gtype == "MultiPolygon" else [])
    for poly in polys:
        if not poly:
            continue
        if point_in_ring(lng, lat, poly[0]):
            if not any(point_in_ring(lng, lat, hole) for hole in poly[1:]):
                return True
    return False


def bbox_of(geom: dict) -> tuple[float, float, float, float]:
    minx = miny = float("inf")
    maxx = maxy = float("-inf")
    gtype = geom.get("type")
    polys = [geom["coordinates"]] if gtype == "Polygon" else (geom.get("coordinates") if gtype == "MultiPolygon" else [])
    for poly in polys:
        for ring in poly[:1]:
            for x, y in ring:
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    return minx, miny, maxx, maxy


def main() -> None:
    wards = json.loads(WARDS_PATH.read_text(encoding="utf-8"))
    roads = json.loads(ROADS_PATH.read_text(encoding="utf-8"))

    indexed_wards = []
    acc = {}
    for feat in wards["features"]:
        code = str(feat["properties"]["ward_code"])
        geom = feat["geometry"]
        indexed_wards.append((code, bbox_of(geom), geom))
        acc[code] = {"main": 0.0, "alley": 0.0}

    matched = 0
    unmatched = 0
    for feat in roads["features"]:
        geom = feat.get("geometry") or {}
        if geom.get("type") == "LineString":
            lines = [geom.get("coordinates") or []]
        elif geom.get("type") == "MultiLineString":
            lines = geom.get("coordinates") or []
        else:
            continue
        is_alley = bool((feat.get("properties") or {}).get("is_alley"))
        bucket = "alley" if is_alley else "main"

        for coords in lines:
            if len(coords) < 2:
                continue
            length = line_length_km(coords)
            mid = coords[len(coords) // 2]
            mx, my = mid[0], mid[1]
            hit_code = None
            for code, (minx, miny, maxx, maxy), wgeom in indexed_wards:
                if minx <= mx <= maxx and miny <= my <= maxy:
                    if point_in_geom(mx, my, wgeom):
                        hit_code = code
                        break
            if hit_code is not None:
                acc[hit_code][bucket] += length
                matched += 1
            else:
                unmatched += 1

    total_main = 0.0
    total_alley = 0.0
    zero_wards = 0
    for feat in wards["features"]:
        code = str(feat["properties"]["ward_code"])
        m = round(acc[code]["main"], 1)
        a = round(acc[code]["alley"], 1)
        total = m + a
        ratio = round((m / total) * 100.0, 1) if total > 0 else 0.0
        feat["properties"]["road_main_km"] = m
        feat["properties"]["road_alley_km"] = a
        feat["properties"]["road_main_ratio"] = ratio
        total_main += m
        total_alley += a
        if total == 0:
            zero_wards += 1

    WARDS_PATH.write_text(
        json.dumps(wards, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    top5 = sorted(
        wards["features"],
        key=lambda f: f["properties"]["road_main_km"],
        reverse=True,
    )[:5]
    print(f"Wards updated: {len(wards['features'])} | Roads matched: {matched} | unmatched: {unmatched}")
    print(f"Total main km: {total_main:.1f} | Total alley km: {total_alley:.1f} | Zero-road wards: {zero_wards}")
    print("Top 5 by road_main_km:")
    for f in top5:
        p = f["properties"]
        print(f"  {p['name']} ({p['ward_code']}): main={p['road_main_km']} km, alley={p['road_alley_km']} km, ratio={p['road_main_ratio']}%")


if __name__ == "__main__":
    main()
