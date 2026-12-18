"""Tự động thu thập bảng dân số 104 xã/phường tỉnh Hưng Yên (P1 – Minh Tuấn, Bước 3.1 Cách 1).

Đọc khóa `gisServerId` (ví dụ: diaphanhanhchinhcapxa_2025.720) từ 104 file thô
trong `data/raw/wards/*.geojson`, truy vấn cổng dữ liệu bản đồ sáp nhập hành chính
`https://sapnhap.bando.com.vn` (Cục Đo đạc, Bản đồ và Thông tin địa lý Việt Nam)
để lấy quy mô dân số theo Nghị quyết 1666/NQ-UBTVQH15.

Đầu ra:
  - data/raw/population/sapnhap_metadata_cache.json (lưu cache phản hồi gốc)
  - data/raw/population/population_hung_yen.csv     (bảng CSV chuẩn để ghép vào wards.geojson)

Cách chạy:
    python scripts/fetch_p1_population.py
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
import json
import re
import sys
import time
from pathlib import Path

import requests

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parents[1]
RAW_WARDS_DIR = REPO_ROOT / "data" / "raw" / "wards"
RAW_PROV_PATH = REPO_ROOT / "data" / "raw" / "province" / "33_hung_yen.geojson"
OUT_POP_DIR = REPO_ROOT / "data" / "raw" / "population"
CACHE_PATH = OUT_POP_DIR / "sapnhap_metadata_cache.json"
CSV_PATH = OUT_POP_DIR / "population_hung_yen.csv"

BASE_URL = "https://sapnhap.bando.com.vn"
CO_DVHC_URL = f"{BASE_URL}/p.co_dvhc_id"
PREAD_JSON_URL = f"{BASE_URL}/pread_json"

DEFAULT_POP_YEAR = 2025
DEFAULT_SOURCE = "sapnhap.bando.com.vn (NQ 1666/NQ-UBTVQH15)"

HEADERS = {
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    "Accept": "application/json, text/plain, */*",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) HungYenMarketResearch/1.0",
    "Origin": BASE_URL,
    "Referer": f"{BASE_URL}/",
}


def parse_population(raw_val) -> int | None:
    """Chuyển chuỗi dân số kiểu Việt Nam ('68.982', '68,982', '20611') thành số nguyên."""
    if raw_val is None:
        return None
    if isinstance(raw_val, int):
        return raw_val if raw_val > 0 else None
    if isinstance(raw_val, float):
        return int(round(raw_val)) if raw_val > 0 else None

    s = str(raw_val).strip()
    if not s:
        return None
    # Bỏ chữ 'người', khoảng trắng thừa
    s = re.sub(r"(?i)người|nguoi", "", s).strip()
    s = s.replace(" ", "")

    # Trường hợp có cả dấu chấm và dấu phẩy (vd: '68.982,0' hoặc '68,982.0')
    if "." in s and "," in s:
        if s.rfind(",") > s.rfind("."):
            s = s.split(",")[0].replace(".", "")
        else:
            s = s.split(".")[0].replace(",", "")
    elif re.fullmatch(r"\d{1,3}(\.\d{3})+", s):
        s = s.replace(".", "")
    elif re.fullmatch(r"\d{1,3}(,\d{3})+", s):
        s = s.replace(",", "")
    else:
        # Giữ lại chữ số nếu là chuỗi số thuần hoặc có phân tách
        digits = re.sub(r"[^\d]", "", s)
        s = digits

    if not s or not s.isdigit():
        return None
    val = int(s)
    return val if val > 0 else None


def load_first_props(path: Path) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    feat = data["features"][0] if data.get("type") == "FeatureCollection" else data
    return feat.get("properties") or {}


def fetch_one_malk(malk: str, session: requests.Session) -> dict:
    """Truy vấn metadata từ /p.co_dvhc_id, fallback sang /pread_json nếu cần."""
    last_err = ""
    for attempt in range(3):
        if attempt > 0:
            time.sleep(0.4 * attempt)
        try:
            resp = session.post(CO_DVHC_URL, data={"malk": malk}, headers=HEADERS, timeout=25)
            if resp.status_code == 200 and resp.text.strip():
                payload = resp.json()
                item = payload[0] if isinstance(payload, list) and payload else payload
                if isinstance(item, dict) and item.get("dansonguoi") is not None:
                    return {"endpoint": "p.co_dvhc_id", "data": item}
        except Exception as exc:  # noqa: BLE001
            last_err = f"p.co_dvhc_id: {exc}"

        try:
            resp2 = session.post(PREAD_JSON_URL, data={"id": malk}, headers=HEADERS, timeout=25)
            if resp2.status_code == 200 and resp2.text.strip():
                payload2 = resp2.json()
                feats = payload2.get("features") or []
                if feats:
                    props = feats[0].get("properties") or {}
                    ds = props.get("a08_ds") or props.get("a07_ds")
                    if ds is not None:
                        return {
                            "endpoint": "pread_json",
                            "data": {
                                "malk": malk,
                                "dansonguoi": ds,
                                "dientichkm2": props.get("a07_dt") or props.get("a06_dt"),
                                "truocsapnhap": props.get("a05_truocsn") or props.get("a04_truocsn") or "",
                                "cancu": "Nghị quyết 1666/NQ-UBTVQH15",
                            },
                        }
        except Exception as exc:  # noqa: BLE001
            last_err = f"pread_json: {exc}"

    return {"endpoint": "error", "error": last_err, "data": {}}


def main() -> int:
    ward_files = sorted(RAW_WARDS_DIR.glob("*.geojson"))
    if not ward_files:
        print(f"[LỖI] Không tìm thấy file *.geojson trong {RAW_WARDS_DIR}")
        return 1

    OUT_POP_DIR.mkdir(parents=True, exist_ok=True)
    cache: dict[str, dict] = {}
    if CACHE_PATH.exists():
        try:
            cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            cache = {}

    items = []
    for wf in ward_files:
        p = load_first_props(wf)
        items.append(
            {
                "ward_code": str(p.get("code") or "").strip(),
                "name": str(p.get("fullName") or p.get("name") or "").strip(),
                "area_km2": round(float(p.get("areaKm2") or 0.0), 2),
                "malk": str(p.get("gisServerId") or "").strip(),
            }
        )
    items.sort(key=lambda x: x["ward_code"])

    # Thử lấy thêm thông tin cấp tỉnh để đối chiếu tổng
    prov_malk = ""
    if RAW_PROV_PATH.exists():
        prov_malk = str(load_first_props(RAW_PROV_PATH).get("gisServerId") or "").strip()

    to_fetch = [it["malk"] for it in items if it["malk"] and parse_population(cache.get(it["malk"], {}).get("data", {}).get("dansonguoi")) is None]
    if prov_malk and prov_malk not in cache:
        to_fetch.append(prov_malk)

    print(f"Tổng số xã/phường: {len(items)} | Cần tải mới từ sapnhap.bando.com.vn: {len(to_fetch)}")

    if to_fetch:
        with requests.Session() as session:
            with ThreadPoolExecutor(max_workers=8) as pool:
                fut_map = {pool.submit(fetch_one_malk, malk, session): malk for malk in to_fetch}
                done_cnt = 0
                for fut in as_completed(fut_map):
                    malk = fut_map[fut]
                    res = fut.result()
                    if res.get("endpoint") != "error":
                        cache[malk] = res
                    else:
                        print(f"  [cảnh báo] Không lấy được {malk}: {res.get('error')}")
                    done_cnt += 1
                    if done_cnt % 20 == 0 or done_cnt == len(to_fetch):
                        print(f"  Tiến độ: {done_cnt}/{len(to_fetch)}")

        CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")

    rows = []
    matched = 0
    total_pop = 0
    for it in items:
        meta = cache.get(it["malk"], {}).get("data", {})
        pop = parse_population(meta.get("dansonguoi"))
        truoc_sn = str(meta.get("truocsapnhap") or "").strip()
        cancu = str(meta.get("cancu") or "").strip()
        src_label = f"sapnhap.bando.com.vn ({cancu})" if cancu else DEFAULT_SOURCE

        if pop is not None:
            matched += 1
            total_pop += pop
            pop_year = DEFAULT_POP_YEAR
            src_val = src_label
        else:
            pop_year = ""
            src_val = "Chưa có số liệu"

        rows.append(
            {
                "ward_code": it["ward_code"],
                "name": it["name"],
                "area_km2": it["area_km2"],
                "population": pop if pop is not None else "",
                "population_year": pop_year,
                "source_population": src_val,
                "truoc_sap_nhap": truoc_sn,
                "gis_server_id": it["malk"],
            }
        )

    fieldnames = [
        "ward_code",
        "name",
        "area_km2",
        "population",
        "population_year",
        "source_population",
        "truoc_sap_nhap",
        "gis_server_id",
    ]
    with CSV_PATH.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    prov_pop = None
    if prov_malk and prov_malk in cache:
        prov_pop = parse_population(cache[prov_malk].get("data", {}).get("dansonguoi"))

    print("\n=== KẾT QUẢ THU THẬP DÂN SỐ (BƯỚC 3.1) ===")
    print(f"- File bảng đã lưu: {CSV_PATH}")
    print(f"- Số xã/phường lấy được dân số: {matched}/{len(items)} (thiếu: {len(items) - matched})")
    print(f"- Tổng dân số cộng dồn 104 xã/phường: {total_pop:,} người")
    if prov_pop:
        diff = total_pop - prov_pop
        print(f"- Dân số cấp tỉnh trên sapnhap.bando.com.vn: {prov_pop:,} người (chênh lệch: {diff:+,} người)")
    print("- Mẫu 5 xã/phường đầu tiên:")
    for r in rows[:5]:
        print(f"    {r['ward_code']} | {r['name']} | DT={r['area_km2']} km² | DS={r['population']}")

    return 0 if matched > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
