"""Ghép bảng dân số vào data/processed/wards.geojson theo ward_code (P1 – Minh Tuấn, Bước 4).

Đọc:
  - data/raw/population/population_hung_yen.csv
  - data/processed/wards.geojson

Cập nhật các trường trong properties của từng xã/phường theo docs/03-du-lieu-va-schema.md:
  - population        (int | null)
  - population_year   (int | null)
  - density           (float | null) = round(population / area_km2, 1)
  - source_population (str)

Cách dùng:
    python scripts/join_population.py
"""

import argparse
import csv
import json
import random
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CSV = REPO_ROOT / "data" / "raw" / "population" / "population_hung_yen.csv"
DEFAULT_WARDS = REPO_ROOT / "data" / "processed" / "wards.geojson"


def load_population_csv(csv_path: Path) -> dict[str, dict]:
    if not csv_path.exists():
        raise FileNotFoundError(f"Không tìm thấy bảng dân số: {csv_path}")

    records: dict[str, dict] = {}
    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for idx, row in enumerate(reader, start=2):
            code = str(row.get("ward_code") or "").strip()
            if not code:
                raise ValueError(f"Dòng {idx} trong {csv_path.name} thiếu ward_code")
            if code in records:
                raise ValueError(f"Trùng ward_code '{code}' trong {csv_path.name} (dòng {idx})")

            raw_pop = str(row.get("population") or "").strip()
            raw_year = str(row.get("population_year") or "").strip()
            raw_src = str(row.get("source_population") or "").strip()

            pop = int(raw_pop) if raw_pop != "" else None
            year = int(raw_year) if (pop is not None and raw_year != "") else None
            src = raw_src if (pop is not None and raw_src) else "Chưa có số liệu"

            records[code] = {
                "name": str(row.get("name") or "").strip(),
                "population": pop,
                "population_year": year,
                "source_population": src,
            }
    return records


def join_population(csv_path: Path, wards_path: Path) -> int:
    if not wards_path.exists():
        raise FileNotFoundError(
            f"Không tìm thấy {wards_path}. Hãy chạy python scripts/build_p1_boundaries.py trước."
        )

    pop_map = load_population_csv(csv_path)
    geojson = json.loads(wards_path.read_text(encoding="utf-8"))
    features = geojson.get("features") or []

    joined_count = 0
    null_count = 0
    total_pop = 0
    total_area = 0.0

    for feat in features:
        props = feat.get("properties") or {}
        code = str(props.get("ward_code") or "").strip()
        area_km2 = float(props.get("area_km2") or 0.0)
        total_area += area_km2

        rec = pop_map.get(code)
        if rec and rec["population"] is not None and area_km2 > 0:
            pop = rec["population"]
            density = round(pop / area_km2, 1)
            props["population"] = pop
            props["population_year"] = rec["population_year"]
            props["density"] = density
            props["source_population"] = rec["source_population"]
            joined_count += 1
            total_pop += pop
        else:
            props["population"] = None
            props["population_year"] = None
            props["density"] = None
            props["source_population"] = "Chưa có số liệu"
            null_count += 1

    wards_path.write_text(json.dumps(geojson, ensure_ascii=False, indent=2), encoding="utf-8")

    print("=== KẾT QUẢ GHÉP DÂN SỐ VÀO WARDS.GEOJSON (BƯỚC 4) ===")
    print(f"- File cập nhật: {wards_path}")
    print(f"- Tổng số xã/phường: {len(features)} | Đã ghép dân số: {joined_count} | Còn null: {null_count}")
    print(f"- Tổng diện tích: {total_area:,.2f} km² | Tổng dân số: {total_pop:,} người")
    if total_area > 0 and total_pop > 0:
        print(f"- Mật độ trung bình toàn tỉnh: {total_pop / total_area:,.1f} người/km²")

    # Kiểm tra công thức 5 xã ngẫu nhiên cố định seed để dễ tái lập trong báo cáo
    valid_feats = [f["properties"] for f in features if f["properties"].get("population") is not None]
    if valid_feats:
        rng = random.Random(33)
        samples = rng.sample(valid_feats, k=min(5, len(valid_feats)))
        print("\n- Kiểm tra đối chiếu 5 xã/phường ngẫu nhiên (seed=33):")
        for p in samples:
            expected_density = round(p["population"] / p["area_km2"], 1)
            ok = expected_density == p["density"]
            print(
                f"    [{ 'OK' if ok else 'SAI' }] {p['ward_code']} | {p['name']} | "
                f"pop={p['population']:,} / area={p['area_km2']} km² -> density={p['density']:,} người/km²"
            )

        top_pop = sorted(valid_feats, key=lambda x: x["population"], reverse=True)[:5]
        print("\n- Top 5 xã/phường đông dân nhất tỉnh Hưng Yên:")
        for i, p in enumerate(top_pop, start=1):
            print(f"    {i}. {p['name']} ({p['ward_code']}): {p['population']:,} người | mật độ {p['density']:,} người/km²")

    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Ghép bảng dân số vào wards.geojson theo ward_code.")
    parser.add_argument("--csv", default=str(DEFAULT_CSV), help="Đường dẫn file CSV dân số")
    parser.add_argument("--wards", default=str(DEFAULT_WARDS), help="Đường dẫn file wards.geojson")
    args = parser.parse_args()
    return join_population(Path(args.csv), Path(args.wards))


if __name__ == "__main__":
    raise SystemExit(main())
