#!/usr/bin/env python3
"""Conservative T012 cleanup for roads.geojson and pois.geojson.

Default: reads data/processed/{roads,pois,province}.geojson and writes
review copies to data/processed/t012_review/. It never overwrites source files.

After reviewing and validating the staged files, rerun with --apply to back up
and replace the official roads.geojson and pois.geojson.

No simplification is applied by default. Missing names are preserved as "".
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any, Iterable

from shapely.geometry import (
    GeometryCollection,
    LineString,
    MultiLineString,
    Point,
    mapping,
    shape,
)
from shapely.validation import make_valid

try:
    from schema import POI_CATEGORIES
except ImportError:  # pragma: no cover - fallback for unusual invocation
    POI_CATEGORIES = [
        "education", "health", "food", "retail",
        "government", "transport", "tourism", "other",
    ]

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_DIR = ROOT / "data" / "processed"
DEFAULT_PROVINCE = DEFAULT_DATA_DIR / "province.geojson"

EDUCATION = {
    "school", "university", "college",
    "kindergarten", "library", "prep_school"
}

HEALTH = {"hospital", "clinic", "pharmacy", "doctors", "dentist"}
FOOD = {
    "restaurant", "cafe", "fast_food",
    "bar", "pub", "bakery", "biergarten"
}

RETAIL_AMENITY = {"supermarket", "convenience", "marketplace", "market"}
GOVERNMENT = {
    "townhall", "police", "post_office",
    "courthouse", "fire_station"
}
TRANSPORT = {
    "bus_station", "fuel", "parking",
    "ferry_terminal", "parking_space",
    "motorcycle_parking", "charging_station"
}
ALLEY_HIGHWAYS = {"service", "living_street", "track", "alley", "footway"}


def read_fc(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise FileNotFoundError(f"Không tìm thấy file: {path}")
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if data.get("type") != "FeatureCollection" or not isinstance(data.get("features"), list):
        raise ValueError(f"File không phải FeatureCollection hợp lệ: {path}")
    return data


def load_province(path: Path):
    data = read_fc(path)
    if len(data["features"]) != 1:
        raise ValueError("province.geojson phải có đúng 1 feature.")
    geom_json = data["features"][0].get("geometry")
    if not geom_json:
        raise ValueError("Feature tỉnh không có geometry.")
    geom = shape(geom_json)
    if geom.is_empty:
        raise ValueError("Geometry tỉnh rỗng.")
    if not geom.is_valid:
        geom = make_valid(geom)
    if geom.geom_type not in ("Polygon", "MultiPolygon"):
        raise ValueError(f"Geometry tỉnh không phải Polygon/MultiPolygon: {geom.geom_type}")
    return geom


def line_parts(geom) -> list[LineString]:
    if geom.is_empty:
        return []
    if geom.geom_type == "LineString":
        return [geom] if len(geom.coords) >= 2 and geom.length > 0 else []
    if geom.geom_type == "MultiLineString":
        return [g for g in geom.geoms if len(g.coords) >= 2 and g.length > 0]
    if geom.geom_type == "GeometryCollection":
        parts: list[LineString] = []
        for child in geom.geoms:
            parts.extend(line_parts(child))
        return parts
    return []


def normalize_roads(features: list[dict[str, Any]], province_geom):
    output: list[dict[str, Any]] = []
    seen: set[str] = set()
    stats = Counter()
    geometry_types = Counter()
    alley_counts = Counter()

    for index, feature in enumerate(features, start=1):
        props = feature.get("properties") or {}
        osm_id = str(props.get("osm_id") or "").strip()
        highway = str(props.get("highway") or "").strip()
        if not osm_id or not highway:
            stats["dropped_missing_id_or_highway"] += 1
            continue
        if osm_id in seen:
            stats["duplicates_removed"] += 1
            continue
        seen.add(osm_id)

        geom_json = feature.get("geometry")
        if not geom_json:
            stats["dropped_missing_geometry"] += 1
            continue
        try:
            geom = shape(geom_json)
            if geom.is_empty:
                stats["dropped_empty_geometry"] += 1
                continue
            if not geom.is_valid:
                geom = make_valid(geom)
                stats["geometry_repaired"] += 1
            clipped = geom.intersection(province_geom)
            if clipped.is_empty:
                stats["dropped_outside_province"] += 1
                continue
            parts = line_parts(clipped)
        except Exception:
            stats["dropped_geometry_error"] += 1
            continue
        if not parts:
            stats["dropped_non_line_geometry"] += 1
            continue

        out_geom = parts[0] if len(parts) == 1 else MultiLineString(parts)
        name_value = props.get("name")
        name = "" if name_value is None else str(name_value).strip()
        is_alley = highway in ALLEY_HIGHWAYS or (highway == "residential" and not name)
        out_props = {
            "osm_id": osm_id,
            "name": name,
            "highway": highway,
            "surface": props.get("surface") if props.get("surface") not in ("",) else None,
            "is_alley": bool(is_alley),
            "source": str(props.get("source") or "OSM"),
        }
        output.append({"type": "Feature", "properties": out_props, "geometry": mapping(out_geom)})
        stats["kept"] += 1
        if not name:
            stats["missing_name_kept"] += 1
        geometry_types[out_geom.geom_type] += 1
        alley_counts["alley_true" if is_alley else "alley_false"] += 1

    return {"type": "FeatureCollection", "features": output}, stats, geometry_types, alley_counts


def category_from_raw_type(raw_type: str, existing: str) -> str:
    # Prefer the original OSM tag recorded in raw_type to avoid silently
    # preserving a category that conflicts with the source tag.
    key, sep, value = raw_type.partition("=")
    key, value = key.strip(), value.strip()
    if key == "amenity":
        if value in EDUCATION:
            return "education"
        if value in HEALTH:
            return "health"
        if value in FOOD:
            return "food"
        if value in RETAIL_AMENITY:
            return "retail"
        if value in GOVERNMENT:
            return "government"
        if value in TRANSPORT:
            return "transport"
    elif key == "healthcare":
        return "health"
    elif key == "shop":
        return "retail"
    elif key == "tourism":
        return "tourism"
    elif key == "office" and value == "government":
        return "government"

    if existing in POI_CATEGORIES:
        return existing
    return "other"


def normalize_pois(features: list[dict[str, Any]], province_geom):
    output: list[dict[str, Any]] = []
    seen: set[str] = set()
    stats = Counter()
    categories = Counter()

    for feature in features:
        props = feature.get("properties") or {}
        osm_id = str(props.get("osm_id") or "").strip()
        if not osm_id:
            stats["dropped_missing_osm_id"] += 1
            continue
        if osm_id in seen:
            stats["duplicates_removed"] += 1
            continue
        seen.add(osm_id)

        geom_json = feature.get("geometry")
        if not geom_json:
            stats["dropped_missing_geometry"] += 1
            continue
        try:
            geom = shape(geom_json)
            if geom.geom_type != "Point" or geom.is_empty:
                stats["dropped_non_point_geometry"] += 1
                continue
            if not province_geom.covers(geom):
                stats["dropped_outside_province"] += 1
                continue
        except Exception:
            stats["dropped_geometry_error"] += 1
            continue

        raw_type = str(props.get("raw_type") or "unknown").strip() or "unknown"
        existing_category = str(props.get("category") or "").strip()
        category = category_from_raw_type(raw_type, existing_category)
        name_value = props.get("name")
        name = "" if name_value is None else str(name_value).strip()
        address = props.get("address")
        if address is not None:
            address = str(address).strip() or None

        out_props = {
            "osm_id": osm_id,
            "name": name,
            "category": category,
            "raw_type": raw_type,
            "address": address,
            "source": str(props.get("source") or "OSM"),
        }
        output.append({"type": "Feature", "properties": out_props, "geometry": mapping(geom)})
        stats["kept"] += 1
        if not name:
            stats["missing_name_kept"] += 1
        categories[category] += 1

    return {"type": "FeatureCollection", "features": output}, stats, categories


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temp.replace(path)


def summarize(title: str, stats: Counter) -> list[str]:
    lines = [f"### {title}"]
    if not stats:
        lines.append("- Không có thống kê.")
    else:
        for key, value in sorted(stats.items()):
            lines.append(f"- {key}: {value:,}")
    return lines


def main() -> int:
    parser = argparse.ArgumentParser(description="Chuẩn hóa roads và PoI theo schema dự án.")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR,
                        help="Thư mục chứa roads.geojson, pois.geojson và province.geojson")
    parser.add_argument("--province", type=Path, default=None,
                        help="Đường dẫn province.geojson (mặc định: <data-dir>/province.geojson)")
    parser.add_argument("--output-dir", type=Path, default=None,
                        help="Thư mục review đầu ra (mặc định: <data-dir>/t012_review)")
    parser.add_argument("--apply", action="store_true",
                        help="Sao lưu và thay thế roads.geojson/pois.geojson chính thức")
    args = parser.parse_args()

    data_dir = args.data_dir.resolve()
    province_path = (args.province or (data_dir / "province.geojson")).resolve()
    roads_path = data_dir / "roads.geojson"
    pois_path = data_dir / "pois.geojson"
    if not roads_path.exists() or not pois_path.exists():
        raise FileNotFoundError("Cần có cả roads.geojson và pois.geojson trong data-dir.")

    province_geom = load_province(province_path)
    roads_in = read_fc(roads_path)
    pois_in = read_fc(pois_path)

    roads_out, roads_stats, road_geometry_types, alley_stats = normalize_roads(roads_in["features"], province_geom)
    pois_out, pois_stats, poi_categories = normalize_pois(pois_in["features"], province_geom)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    if args.apply:
        backup_dir = data_dir / "backups" / f"before_t012_{timestamp}"
        backup_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(roads_path, backup_dir / "roads.geojson")
        shutil.copy2(pois_path, backup_dir / "pois.geojson")
        output_dir = data_dir
        print(f"Đã sao lưu file gốc tại: {backup_dir}")
    else:
        output_dir = (args.output_dir or (data_dir / "t012_review")).resolve()

    write_json(output_dir / "roads.geojson", roads_out)
    write_json(output_dir / "pois.geojson", pois_out)

    report_lines = [
        "# T012 – Báo cáo chuẩn hóa roads và PoI",
        "",
        f"- Thời điểm chạy: {datetime.now().isoformat(timespec='seconds')}",
        f"- Thư mục đầu vào: `{data_dir}`",
        f"- Ranh giới: `{province_path}`",
        f"- Chế độ: {'APPLY – đã thay file chính thức sau khi sao lưu' if args.apply else 'REVIEW – không ghi đè file gốc'}",
        "- Không simplify hình học trong lần chạy này.",
        "- Đối tượng thiếu tên được giữ lại với `name = \"\"` theo schema.",
        "",
        *summarize("Roads", roads_stats),
        "",
        "**Road geometry types:**",
        *[f"- {key}: {value:,}" for key, value in sorted(road_geometry_types.items())],
        "",
        "**Road alley flags:**",
        *[f"- {key}: {value:,}" for key, value in sorted(alley_stats.items())],
        "",
        *summarize("PoI", pois_stats),
        "",
        "**PoI categories:**",
        *[f"- {key}: {value:,}" for key, value in sorted(poi_categories.items())],
        "",
        "## File đầu ra",
        f"- `{output_dir / 'roads.geojson'}` ({len(roads_out['features']):,} features)",
        f"- `{output_dir / 'pois.geojson'}` ({len(pois_out['features']):,} features)",
    ]
    report_path = output_dir / "T012_QC_REPORT.md"
    report_path.write_text("\n".join(report_lines) + "\n", encoding="utf-8")

    print("\n=== T012 SUMMARY ===")
    print(f"Roads: {len(roads_in['features']):,} -> {len(roads_out['features']):,} features")
    print(f"PoI:   {len(pois_in['features']):,} -> {len(pois_out['features']):,} features")
    print(f"Roads name rỗng (giữ lại): {roads_stats.get('missing_name_kept', 0):,}")
    print(f"PoI name rỗng (giữ lại):   {pois_stats.get('missing_name_kept', 0):,}")
    print(f"Road is_alley=true: {alley_stats.get('alley_true', 0):,}")
    print("PoI category counts:")
    for category in POI_CATEGORIES:
        print(f"  - {category}: {poi_categories.get(category, 0):,}")
    print(f"\nĐã ghi báo cáo: {report_path}")
    if args.apply:
        print("Đã thay file chính thức; bản gốc nằm trong thư mục backups.")
    else:
        print("Đây là bản REVIEW; file gốc chưa bị thay đổi.")
        print("Tiếp theo kiểm tra: python scripts/check_data.py --data-dir data/processed/t012_review --partial")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # noqa: BLE001
        print(f"[LỖI] {exc}", file=sys.stderr)
        raise SystemExit(1)
