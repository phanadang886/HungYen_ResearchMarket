
import json
from pathlib import Path
from shapely.geometry import shape, mapping

source = Path("data/processed/t012_review/roads.geojson")
output = Path("data/processed/t012_review/roads_simplified_test.geojson")

with source.open("r", encoding="utf-8") as f:
    data = json.load(f)

before_vertices = 0
after_vertices = 0
changed = 0

def count_vertices(geom):
    if geom.geom_type == "LineString":
        return len(geom.coords)
    if geom.geom_type == "MultiLineString":
        return sum(len(line.coords) for line in geom.geoms)
    return 0

for feature in data["features"]:
    geom_data = feature.get("geometry")
    if not geom_data:
        continue

    geom = shape(geom_data)
    before_vertices += count_vertices(geom)

    if geom.geom_type in ("LineString", "MultiLineString"):
        simplified = geom.simplify(
            0.00001,
            preserve_topology=True
        )

        if not simplified.is_empty and simplified.is_valid:
            after_vertices += count_vertices(simplified)
            if not simplified.equals(geom):
                changed += 1
            feature["geometry"] = mapping(simplified)
        else:
            after_vertices += count_vertices(geom)
    else:
        after_vertices += count_vertices(geom)

with output.open("w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

print("=== SIMPLIFY TEST ===")
print("Features:", len(data["features"]))
print("Vertices trước:", before_vertices)
print("Vertices sau:", after_vertices)
print("Features có thay đổi:", changed)
print("Dung lượng trước:", round(source.stat().st_size / 1024**2, 2), "MB")
print("Dung lượng sau:", round(output.stat().st_size / 1024**2, 2), "MB")
print("Đã giữ nguyên file gốc.")
