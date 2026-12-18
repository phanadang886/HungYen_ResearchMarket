"""Chuẩn hóa dữ liệu ranh giới tỉnh và xã/phường Hưng Yên (P1 – Minh Tuấn).

Đọc dữ liệu thô từ:
  - data/raw/province/33_hung_yen.geojson
  - data/raw/wards/*.geojson (104 đơn vị hành chính cấp xã)

Xuất dữ liệu đúng schema dự án (scripts/schema.py) ra:
  - data/processed/province.geojson
  - data/processed/wards.geojson (bản nền, giữ nguyên dân số nếu đã join hoặc để null)

Cách dùng:
    python scripts/build_p1_boundaries.py
"""

import json
import sys
from pathlib import Path

from shapely.geometry import mapping, shape
from shapely.validation import make_valid

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parents[1]
RAW_PROVINCE_PATH = REPO_ROOT / "data" / "raw" / "province" / "33_hung_yen.geojson"
RAW_WARDS_DIR = REPO_ROOT / "data" / "raw" / "wards"
OUT_DIR = REPO_ROOT / "data" / "processed"

PROVINCE_SOURCE = "vietnamese-provinces-database (sapnhap.bando.com.vn, NQ 202/2025/QH15)"


def clean_geometry(geom_dict: dict) -> dict:
    """Đảm bảo geometry hợp lệ và là Polygon hoặc MultiPolygon."""
    geom = shape(geom_dict)
    if not geom.is_valid:
        geom = make_valid(geom)
    if geom.geom_type not in ("Polygon", "MultiPolygon"):
        polys = [g for g in getattr(geom, "geoms", []) if g.geom_type in ("Polygon", "MultiPolygon")]
        if len(polys) == 1:
            geom = polys[0]
        elif polys:
            from shapely.ops import unary_union
            geom = unary_union(polys)
    return mapping(geom)


def load_first_feature(path: Path) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("type") == "FeatureCollection":
        return data["features"][0]
    if data.get("type") == "Feature":
        return data
    raise ValueError(f"Định dạng GeoJSON không hợp lệ: {path}")


def build_province() -> Path:
    if not RAW_PROVINCE_PATH.exists():
        raise FileNotFoundError(f"Không tìm thấy file thô: {RAW_PROVINCE_PATH}")

    feat = load_first_feature(RAW_PROVINCE_PATH)
    raw_props = feat.get("properties") or {}
    province_code = str(raw_props.get("code") or "33").strip()
    area_km2 = round(float(raw_props.get("areaKm2") or 2514.81), 2)

    out_fc = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {
                    "province_code": province_code,
                    "name": "Hưng Yên",
                    "area_km2": area_km2,
                    "source": PROVINCE_SOURCE,
                },
                "geometry": clean_geometry(feat["geometry"]),
            }
        ],
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUT_DIR / "province.geojson"
    out_path.write_text(json.dumps(out_fc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Đã tạo {out_path} (1 feature, area_km2={area_km2})")
    return out_path


def build_wards() -> Path:
    ward_files = sorted(RAW_WARDS_DIR.glob("*.geojson"))
    if not ward_files:
        raise FileNotFoundError(f"Không tìm thấy file *.geojson nào trong {RAW_WARDS_DIR}")

    features = []
    for wf in ward_files:
        feat = load_first_feature(wf)
        raw_props = feat.get("properties") or {}
        ward_code = str(raw_props.get("code") or "").strip()
        full_name = str(raw_props.get("fullName") or raw_props.get("name") or "").strip()
        area_km2 = round(float(raw_props.get("areaKm2") or 0.0), 2)

        features.append(
            {
                "type": "Feature",
                "properties": {
                    "ward_code": ward_code,
                    "name": full_name,
                    "province_code": "33",
                    "area_km2": area_km2,
                    "population": None,
                    "population_year": None,
                    "density": None,
                    "source_population": "Chưa có số liệu",
                },
                "geometry": clean_geometry(feat["geometry"]),
            }
        )

    features.sort(key=lambda f: f["properties"]["ward_code"])

    out_fc = {
        "type": "FeatureCollection",
        "features": features,
    }
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUT_DIR / "wards.geojson"
    out_path.write_text(json.dumps(out_fc, ensure_ascii=False, indent=2), encoding="utf-8")
    size_mb = out_path.stat().st_size / (1024 * 1024)
    print(f"Đã tạo {out_path} ({len(features)} xã/phường, dung lượng {size_mb:.2f} MB)")
    return out_path


def main() -> int:
    build_province()
    build_wards()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
