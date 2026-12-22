#!/usr/bin/env python3
"""Create a review-only simplified copy of roads.geojson for T027.

The official data/processed/roads.geojson is never overwritten.
Requires Shapely >= 2.0 and pyproj (included via geopandas dependencies).
Run from the project root:
    python scripts/test_simplify_roads_t027.py
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

import shapely
from pyproj import Transformer
from shapely.geometry import mapping, shape
from shapely.ops import transform

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "processed" / "roads.geojson"
REVIEW_DIR = ROOT / "data" / "processed" / "t027_review"
OUTPUT = REVIEW_DIR / "roads.geojson"
REPORT = REVIEW_DIR / "T027_SIMPLIFY_REPORT.md"


def vertex_count(geom) -> int:
    return len(shapely.get_coordinates(geom))


def main() -> int:
    parser = argparse.ArgumentParser(description="Tạo bản roads simplify thử nghiệm, không ghi đè file gốc.")
    parser.add_argument("--tolerance", type=float, default=10.0, help="Ngưỡng simplify theo mét trong EPSG:32648 (mặc định 10 m).")
    args = parser.parse_args()

    if args.tolerance <= 0:
        parser.error("--tolerance phải lớn hơn 0.")
    if not SOURCE.exists():
        print(f"Không tìm thấy file nguồn: {SOURCE}", file=sys.stderr)
        return 1

    print(f"Đọc: {SOURCE}")
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    if data.get("type") != "FeatureCollection" or not isinstance(data.get("features"), list):
        print("File nguồn không phải GeoJSON FeatureCollection hợp lệ.", file=sys.stderr)
        return 1

    # Hưng Yên nằm trong UTM zone 48N; xử lý tolerance bằng mét, sau đó trả về WGS84.
    to_metric = Transformer.from_crs("EPSG:4326", "EPSG:32648", always_xy=True).transform
    to_wgs84 = Transformer.from_crs("EPSG:32648", "EPSG:4326", always_xy=True).transform

    output_features = []
    original_vertices = 0
    output_vertices = 0
    fallback_count = 0
    empty_or_invalid_fallback_count = 0
    type_changed_count = 0
    original_length_m = 0.0
    output_length_m = 0.0
    original_types = Counter()
    output_types = Counter()

    total = len(data["features"])
    for index, feature in enumerate(data["features"], start=1):
        geometry_json = feature.get("geometry")
        if not geometry_json:
            raise ValueError(f"Feature #{index} không có geometry; dừng để tránh bỏ sót dữ liệu.")

        original_geom = shape(geometry_json)
        if original_geom.geom_type not in ("LineString", "MultiLineString"):
            raise ValueError(f"Feature #{index} có geometry không phải line: {original_geom.geom_type}")

        original_vertices += vertex_count(original_geom)
        original_types[original_geom.geom_type] += 1
        projected = transform(to_metric, original_geom)
        original_length_m += projected.length

        simplified = projected.simplify(args.tolerance, preserve_topology=False)
        used_original = False
        if simplified.is_empty:
            simplified = projected
            used_original = True

        result_geom = transform(to_wgs84, simplified)
        # Làm tròn tọa độ về 6 chữ số thập phân (~0,1 m) để GeoJSON không phình do số thập phân.
        result_geom = shapely.set_precision(result_geom, grid_size=0.000001, mode="valid_output")

        if result_geom.is_empty or not result_geom.is_valid:
            result_geom = original_geom
            used_original = True
            empty_or_invalid_fallback_count += 1
        if result_geom.geom_type != original_geom.geom_type:
            result_geom = original_geom
            used_original = True
            type_changed_count += 1

        if used_original:
            fallback_count += 1

        final_projected = transform(to_metric, result_geom)
        output_length_m += final_projected.length
        output_vertices += vertex_count(result_geom)
        output_types[result_geom.geom_type] += 1

        new_feature = dict(feature)
        new_feature["geometry"] = mapping(result_geom)
        output_features.append(new_feature)

        if index % 20000 == 0:
            print(f"Đã xử lý {index:,}/{total:,} features...")

    result = dict(data)
    result["features"] = output_features
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    if len(output_features) != total:
        raise RuntimeError("Số lượng feature đầu ra thay đổi; không chấp nhận bản thử nghiệm.")

    size_bytes = OUTPUT.stat().st_size
    size_mib = size_bytes / (1024 * 1024)
    reduction = (1 - output_vertices / original_vertices) * 100 if original_vertices else 0
    length_delta = (output_length_m / original_length_m - 1) * 100 if original_length_m else 0

    report = f"""# T027 – Báo cáo thử simplify roads

- File nguồn: `data/processed/roads.geojson` (được giữ nguyên)
- File thử nghiệm: `data/processed/t027_review/roads.geojson`
- CRS xử lý: EPSG:32648 (mét); CRS đầu ra: EPSG:4326 (WGS84)
- Simplify tolerance: {args.tolerance:g} m
- Số feature: {total:,} -> {len(output_features):,}
- Vertices: {original_vertices:,} -> {output_vertices:,} (giảm {reduction:.2f}%)
- Độ dài tổng: thay đổi {length_delta:.4f}%
- Feature dùng lại geometry gốc do simplify làm rỗng: {fallback_count:,}
- Fallback do geometry đầu ra rỗng/không hợp lệ (đã giữ geometry gốc): {empty_or_invalid_fallback_count:,}
- Geometry type thay đổi: {type_changed_count:,}
- Loại geometry trước: `{dict(original_types)}`
- Loại geometry sau: `{dict(output_types)}`
- Dung lượng đầu ra: {size_bytes:,} bytes ({size_mib:.2f} MiB)

**Lưu ý:** Đây là bản REVIEW để so sánh trong QGIS, chưa thay thế file chính thức.
"""
    REPORT.write_text(report, encoding="utf-8")

    print("\n=== T027 SIMPLIFY TEST ===")
    print(f"Features: {total:,} -> {len(output_features):,}")
    print(f"Vertices: {original_vertices:,} -> {output_vertices:,} (giảm {reduction:.2f}%)")
    print(f"Thay đổi tổng chiều dài: {length_delta:.4f}%")
    print(f"Fallback geometry gốc: {fallback_count:,}")
    print(f"Fallback do geometry rỗng/không hợp lệ (đã giữ geometry gốc): {empty_or_invalid_fallback_count:,}")
    print(f"Geometry type thay đổi: {type_changed_count:,}")
    print(f"Dung lượng đầu ra: {size_mib:.2f} MiB ({size_bytes:,} bytes)")
    print(f"Đầu ra REVIEW: {OUTPUT}")
    print(f"Báo cáo: {REPORT}")
    print("File roads.geojson chính thức không bị ghi đè.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
