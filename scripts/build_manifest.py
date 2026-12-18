"""Tạo layers.json từ các file GeoJSON có trong thư mục dữ liệu.

Cách dùng:
    python scripts/build_manifest.py
    python scripts/build_manifest.py --data-dir data/samples
"""

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from schema import DEFAULT_DATA_DIR, LAYER_SPECS, REPO_ROOT

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def resolve_data_dir(raw: str) -> Path:
    p = Path(raw)
    return p if p.is_absolute() else (REPO_ROOT / p)


def build_manifest(data_dir: Path) -> dict:
    layers = []
    province = None
    for spec in LAYER_SPECS:
        path = data_dir / spec["file"]
        if not path.exists():
            continue
        try:
            with path.open("r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception as exc:  # noqa: BLE001
            print(f"  [cảnh báo] Bỏ qua {spec['file']}: không đọc được JSON ({exc})")
            continue
        features = data.get("features") if isinstance(data, dict) else None
        if not isinstance(features, list):
            print(f"  [cảnh báo] Bỏ qua {spec['file']}: không phải FeatureCollection")
            continue
        geometry_types = sorted(
            {
                (ft.get("geometry") or {}).get("type")
                for ft in features
                if isinstance(ft, dict) and ft.get("geometry")
            }
            - {None}
        )
        field_names = set()
        for ft in features[:50]:
            if isinstance(ft, dict) and isinstance(ft.get("properties"), dict):
                field_names.update(ft["properties"].keys())
        layers.append(
            {
                "id": spec["id"],
                "name": spec["name"],
                "file": spec["file"],
                "url": f"/data/{spec['file']}",
                "mapLayerType": spec["map_layer_type"],
                "geometryTypes": geometry_types,
                "featureCount": len(features),
                "fields": sorted(field_names),
            }
        )
        if spec["id"] == "province" and features:
            props = features[0].get("properties") or {}
            province = {
                "code": str(props.get("province_code", "")),
                "name": props.get("name", ""),
            }
    manifest = {
        "province": province,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "complete": len(layers) == len(LAYER_SPECS),
        "layers": layers,
    }
    out_path = data_dir / "layers.json"
    with out_path.open("w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="Tạo layers.json từ dữ liệu GeoJSON.")
    parser.add_argument("--data-dir", default=str(DEFAULT_DATA_DIR), help="Thư mục chứa các file geojson")
    args = parser.parse_args()
    data_dir = resolve_data_dir(args.data_dir)
    manifest = build_manifest(data_dir)
    print(f"Đã ghi {data_dir / 'layers.json'}")
    for layer in manifest["layers"]:
        print(f"  - {layer['id']}: {layer['featureCount']} feature ({layer['file']})")
    if not manifest["layers"]:
        print("Chưa có lớp dữ liệu nào. Hãy đặt file GeoJSON vào thư mục dữ liệu trước.")
        return 1
    if not manifest["complete"]:
        missing = len(LAYER_SPECS) - len(manifest["layers"])
        print(f"Lưu ý: còn thiếu {missing} lớp dữ liệu (manifest.complete=false).")
    else:
        print("Đủ 5 file / 6 nhóm dữ liệu.")
    return 0


if __name__ == "__main__":
    sys.exit(main())