"""Kiểm tra dữ liệu trong data/processed (hoặc thư mục chỉ định) theo schema.

Cách dùng:
    python scripts/check_data.py
    python scripts/check_data.py --partial
    python scripts/check_data.py --data-dir data/samples
"""

import argparse
import json
import sys
from pathlib import Path

from schema import DEFAULT_DATA_DIR, LAYER_SPECS, REPO_ROOT, VIETNAM_BOUNDS

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

NUMERIC_TYPES = (int, float)


def resolve_data_dir(raw: str) -> Path:
    p = Path(raw)
    return p if p.is_absolute() else (REPO_ROOT / p)


def iter_coords(geometry: dict):
    """Sinh ra các cặp (lng, lat) từ mọi loại geometry GeoJSON."""
    if not isinstance(geometry, dict):
        return
    gtype = geometry.get("type")
    coords = geometry.get("coordinates")
    if gtype == "Point":
        yield coords
    elif gtype in ("MultiPoint", "LineString"):
        yield from (coords or [])
    elif gtype in ("MultiLineString", "Polygon"):
        for part in coords or []:
            yield from part
    elif gtype == "MultiPolygon":
        for polygon in coords or []:
            for ring in polygon:
                yield from ring
    elif gtype == "GeometryCollection":
        for g in geometry.get("geometries", []):
            yield from iter_coords(g)


def check_feature(spec: dict, idx: int, feature: dict, seen: dict) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    fn = f"{spec['file']} feature #{idx}"

    if not isinstance(feature, dict) or feature.get("type") != "Feature":
        return [f"{fn}: không phải Feature hợp lệ"], warnings

    geometry = feature.get("geometry")
    if not isinstance(geometry, dict):
        errors.append(f"{fn}: thiếu geometry")
    else:
        gtype = geometry.get("type")
        if gtype not in spec["geometry_types"]:
            errors.append(
                f"{fn}: geometry '{gtype}' không hợp lệ, cần {spec['geometry_types']}"
            )
        for coord in iter_coords(geometry):
            if (
                not isinstance(coord, (list, tuple))
                or len(coord) < 2
                or not all(isinstance(v, NUMERIC_TYPES) for v in coord[:2])
            ):
                errors.append(f"{fn}: tọa độ không hợp lệ: {coord!r}")
                continue
            lng, lat = coord[0], coord[1]
            if not (VIETNAM_BOUNDS["min_lng"] <= lng <= VIETNAM_BOUNDS["max_lng"]):
                errors.append(f"{fn}: kinh độ {lng} ngoài Việt Nam (có thể nhập nhầm lat/lng)")
                break
            if not (VIETNAM_BOUNDS["min_lat"] <= lat <= VIETNAM_BOUNDS["max_lat"]):
                errors.append(f"{fn}: vĩ độ {lat} ngoài Việt Nam (có thể nhập nhầm lat/lng)")
                break

    props = feature.get("properties")
    if not isinstance(props, dict):
        errors.append(f"{fn}: thiếu properties")
        return errors, warnings

    for field in spec["required_fields"]:
        if field not in props:
            errors.append(f"{fn}: thiếu trường '{field}'")
    for field in spec["non_null_fields"]:
        if field in props and (props.get(field) is None or props.get(field) == ""):
            errors.append(f"{fn}: trường '{field}' không được để trống")
    for field in spec["non_negative_fields"]:
        val = props.get(field)
        if val is not None and (not isinstance(val, NUMERIC_TYPES) or val < 0):
            errors.append(f"{fn}: trường '{field}' phải là số >= 0 (đang là {val!r})")
    for field in spec["bool_fields"]:
        val = props.get(field)
        if field in props and not isinstance(val, bool):
            errors.append(f"{fn}: trường '{field}' phải là true/false (đang là {val!r})")
    for field in spec["year_fields"]:
        val = props.get(field)
        if val is not None and (
            not isinstance(val, int) or isinstance(val, bool) or not (1999 <= val <= 2100)
        ):
            errors.append(f"{fn}: trường '{field}' phải là năm 1999..2100 (đang là {val!r})")
    for field, allowed in spec["enums"].items():
        val = props.get(field)
        if val is not None and val not in allowed:
            errors.append(f"{fn}: '{field}' = {val!r} không nằm trong {allowed}")

    for field in spec["unique_fields"]:
        val = props.get(field)
        if val is None:
            continue
        if val in seen[field]:
            errors.append(f"{fn}: trùng '{field}' = {val!r} (feature #{seen[field][val]})")
        else:
            seen[field][val] = idx

    if spec["id"] == "wards" and props.get("population") is None:
        warnings.append(f"{fn}: chưa có population (để null nếu chưa có số liệu)")
    if spec["id"] in ("roads", "pois") and not props.get("name"):
        warnings.append(f"{fn}: thiếu tên (name rỗng)")

    return errors, warnings


def check_layer(spec: dict, data_dir: Path) -> dict:
    path = data_dir / spec["file"]
    result = {"file": spec["file"], "label": spec["name"], "errors": [], "warnings": [], "count": 0}
    if not path.exists():
        result["errors"].append(f"Thiếu file {spec['file']}")
        return result

    size_mb = path.stat().st_size / (1024 * 1024)
    if size_mb > 30:
        result["warnings"].append(f"{spec['file']} nặng {size_mb:.1f} MB, nên simplify/lọc bớt")
    elif size_mb > 10:
        result["warnings"].append(f"{spec['file']} nặng {size_mb:.1f} MB, cân nhắc simplify thêm")

    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as exc:  # noqa: BLE001
        result["errors"].append(f"{spec['file']}: không đọc được JSON ({exc})")
        return result

    if not isinstance(data, dict) or data.get("type") != "FeatureCollection":
        result["errors"].append(f"{spec['file']}: phải là GeoJSON FeatureCollection")
        return result
    features = data.get("features")
    if not isinstance(features, list):
        result["errors"].append(f"{spec['file']}: thiếu mảng 'features'")
        return result
    result["count"] = len(features)
    if len(features) < spec["min_features"]:
        result["errors"].append(f"{spec['file']}: cần ít nhất {spec['min_features']} feature")

    seen = {field: {} for field in spec["unique_fields"]}
    for idx, feature in enumerate(features, start=1):
        errs, warns = check_feature(spec, idx, feature, seen)
        result["errors"].extend(errs)
        result["warnings"].extend(warns)

    return result


def validate(data_dir: Path, partial: bool = False) -> bool:
    print(f"Kiểm tra dữ liệu tại: {data_dir}")
    total_errors = 0
    total_warnings = 0
    for spec in LAYER_SPECS:
        path = data_dir / spec["file"]
        if partial and not path.exists():
            print(f"  - {spec['file']}: chưa có (bỏ qua vì --partial)")
            continue
        res = check_layer(spec, data_dir)
        errs, warns = res["errors"], res["warnings"]
        total_errors += len(errs)
        total_warnings += len(warns)
        status = "OK" if not errs else "LỖI"
        print(f"  - {res['file']} ({res['label']}): {res['count']} feature -> {status}")
        for w in warns[:5]:
            print(f"      [cảnh báo] {w}")
        if len(warns) > 5:
            print(f"      [cảnh báo] ... và {len(warns) - 5} cảnh báo khác")
        for e in errs[:12]:
            print(f"      [LỖI] {e}")
        if len(errs) > 12:
            print(f"      [LỖI] ... và {len(errs) - 12} lỗi khác")
    print(f"Kết quả: {total_errors} lỗi, {total_warnings} cảnh báo.")
    if total_errors == 0:
        print("Dữ liệu hợp lệ theo schema.")
        return True
    print("Dữ liệu CHƯA hợp lệ. Sửa các lỗi [LỖI] ở trên rồi chạy lại.")
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Kiểm tra GeoJSON theo schema dự án.")
    parser.add_argument("--data-dir", default=str(DEFAULT_DATA_DIR), help="Thư mục chứa các file geojson")
    parser.add_argument("--partial", action="store_true", help="Bỏ qua các lớp chưa có file")
    args = parser.parse_args()
    ok = validate(resolve_data_dir(args.data_dir), partial=args.partial)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())