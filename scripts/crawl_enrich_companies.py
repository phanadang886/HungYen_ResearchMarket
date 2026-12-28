#!/usr/bin/env python3
"""Mở rộng & chuẩn hóa đa ngành doanh nghiệp tỉnh Hưng Yên (104/104 xã/phường).

Chỉ dùng thư viện chuẩn Python 3 (không phụ thuộc requests/shapely).
- Giữ nguyên 240 doanh nghiệp hiện có (mã định danh, tọa độ WeMap/chỉnh tay, provenance).
- Crawl bổ sung doanh nghiệp công khai từ 104 trang xã/phường trên infodoanhnghiep.com.
- Bóc tách toàn bộ ngành nghề VSIC 4 số (ngành chính + đa lĩnh vực) từ trang chi tiết.
- Phân bổ tọa độ xấp xỉ bên trong ranh giới polygon xã/phường (deterministic golden-angle spiral).
- Ghi đè gọn nhẹ data/processed/companies.geojson (không làm trùng MST / company_id).

Cách dùng:
    python scripts/crawl_enrich_companies.py
    python scripts/crawl_enrich_companies.py --per-ward 16 --detail-limit 1600
"""

from __future__ import annotations

import argparse
import concurrent.futures
import html
import json
import math
import re
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parents[1]
WARDS_PATH = REPO_ROOT / "data" / "processed" / "wards.geojson"
COMPANIES_PATH = REPO_ROOT / "data" / "processed" / "companies.geojson"
CACHE_DIR = REPO_ROOT / "data" / "raw" / "_companies_cache"

PROVINCE_URL = "https://infodoanhnghiep.com/Hung-Yen/"
SOURCE_LABEL = "Cổng tra cứu DN (infodoanhnghiep.com, đối chiếu 12/2026)"
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"

STOP_LOCK = threading.Lock()
DETAIL_BLOCKED = False


def log(msg: str) -> None:
    print(msg, flush=True)


def normalize_vi(value: str | None) -> str:
    if not value:
        return ""
    s = unicodedata.normalize("NFD", str(value))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("đ", "d").replace("Đ", "d")
    s = re.sub(r"\s+", " ", s.lower()).strip()
    return s


# ---------------------------------------------------------------------------
# Pure-Python Polygon / Representative Point / Interior Spread
# ---------------------------------------------------------------------------

def ring_bbox(ring: list[list[float]]) -> tuple[float, float, float, float]:
    xs = [pt[0] for pt in ring]
    ys = [pt[1] for pt in ring]
    return (min(xs), min(ys), max(xs), max(ys))


def point_in_ring(lng: float, lat: float, ring: list[list[float]]) -> bool:
    inside = False
    n = len(ring)
    if n < 3:
        return False
    x1, y1 = ring[0][0], ring[0][1]
    for i in range(1, n + 1):
        x2, y2 = ring[i % n][0], ring[i % n][1]
        if (y1 > lat) != (y2 > lat):
            denom = y2 - y1
            if denom != 0.0:
                x_int = (x2 - x1) * (lat - y1) / denom + x1
                if lng < x_int:
                    inside = not inside
        x1, y1 = x2, y2
    return inside


def point_in_ward(lng: float, lat: float, ward: dict[str, Any]) -> bool:
    bb = ward["bbox"]
    if lng < bb[0] or lng > bb[2] or lat < bb[1] or lat > bb[3]:
        return False
    for pbb, outer, holes in ward["polygons"]:
        if lng < pbb[0] or lng > pbb[2] or lat < pbb[1] or lat > pbb[3]:
            continue
        if point_in_ring(lng, lat, outer):
            if not any(point_in_ring(lng, lat, h) for h in holes):
                return True
    return False


def find_representative_point(ward: dict[str, Any]) -> tuple[float, float]:
    minx, miny, maxx, maxy = ward["bbox"]
    cx, cy = (minx + maxx) / 2.0, (miny + maxy) / 2.0
    if point_in_ward(cx, cy, ward):
        return (cx, cy)
    # Quét lưới nhỏ bên trong bbox để tìm điểm nội tại chắc chắn
    for steps in (7, 13, 21):
        for r in range(1, steps):
            lat = miny + (maxy - miny) * r / steps
            for c in range(1, steps):
                lng = minx + (maxx - minx) * c / steps
                if point_in_ward(lng, lat, ward):
                    return (lng, lat)
    # Fallback: đỉnh đầu tiên của outer ring (dịch nhẹ vào trong)
    outer = ward["polygons"][0][1]
    return (outer[0][0], outer[0][1])


def load_wards(path: Path) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    fc = json.loads(path.read_text(encoding="utf-8-sig"))
    wards: list[dict[str, Any]] = []
    by_code: dict[str, dict[str, Any]] = {}
    by_norm_name: dict[str, dict[str, Any]] = {}
    for feat in fc.get("features", []):
        props = feat.get("properties") or {}
        geom = feat.get("geometry") or {}
        gtype = geom.get("type")
        coords = geom.get("coordinates") or []
        polys_raw = [coords] if gtype == "Polygon" else coords if gtype == "MultiPolygon" else []
        poly_entries = []
        w_minx = w_miny = float("inf")
        w_maxx = w_maxy = float("-inf")
        for poly in polys_raw:
            if not poly:
                continue
            outer = poly[0]
            holes = poly[1:]
            bb = ring_bbox(outer)
            poly_entries.append((bb, outer, holes))
            w_minx = min(w_minx, bb[0])
            w_miny = min(w_miny, bb[1])
            w_maxx = max(w_maxx, bb[2])
            w_maxy = max(w_maxy, bb[3])
        if not poly_entries:
            continue
        code = str(props.get("ward_code") or "").strip()
        name = str(props.get("name") or "").strip()
        w = {
            "ward_code": code,
            "ward_name": name,
            "bbox": (w_minx, w_miny, w_maxx, w_maxy),
            "polygons": poly_entries,
        }
        w["rep"] = find_representative_point(w)
        wards.append(w)
        by_code[code] = w
        by_norm_name[normalize_vi(name)] = w
    return wards, by_code, by_norm_name


def place_in_ward(ward: dict[str, Any], index: int) -> tuple[float, float]:
    cx, cy = ward["rep"]
    minx, miny, maxx, maxy = ward["bbox"]
    span_x = max(0.002, (maxx - minx) * 0.34)
    span_y = max(0.002, (maxy - miny) * 0.34)
    golden = 2.399963229728653  # radians
    theta = (index + 1) * golden
    frac = math.sqrt((index + 1) / 22.0)
    for shrink in (1.0, 0.72, 0.5, 0.3, 0.16, 0.08):
        lng = cx + math.cos(theta) * span_x * min(1.0, frac) * shrink
        lat = cy + math.sin(theta) * span_y * min(1.0, frac) * shrink
        if point_in_ward(lng, lat, ward):
            return (round(lng, 6), round(lat, 6))
    return (round(cx, 6), round(cy, 6))


# ---------------------------------------------------------------------------
# Standardized Multi-Sector VSIC Classifier (12 sectors)
# ---------------------------------------------------------------------------

def vsic_to_sector(code: str) -> str:
    digits = re.sub(r"\D", "", code or "")
    if len(digits) < 2:
        return "Chưa xác định"
    d = int(digits[:2])
    if 1 <= d <= 3:
        return "Nông nghiệp"
    if 5 <= d <= 33:
        return "Sản xuất"
    if d == 35:
        return "Năng lượng"
    if 36 <= d <= 39:
        return "Môi trường"
    if 41 <= d <= 43:
        return "Xây dựng"
    if 45 <= d <= 47:
        return "Thương mại"
    if 49 <= d <= 51:
        return "Vận tải"
    if 52 <= d <= 53:
        return "Logistics"
    if 58 <= d <= 63:
        return "Công nghệ & CNTT"
    if d == 68:
        return "Bất động sản"
    if 85 <= d <= 88:
        return "Giáo dục & Y tế"
    if d in (55, 56, 64, 65, 66) or (69 <= d <= 82) or (90 <= d <= 96):
        return "Dịch vụ"
    return "Dịch vụ"


KEYWORD_SECTORS: list[tuple[str, tuple[str, ...]]] = [
    ("Sản xuất", ("san xuat", " sx ", "sxtm", "sx&tm", "sx-tm", "sx & tm", "sx va tm", "che tao", "co khi", "may mac", "may khau", "det may", "giay da", "nhua", "bao bi", "thuc pham", "san pham", "noi that", "be tong", "gach", "thep", "nha may", "xi nghiep", "cong nghiep", "industrial", "mold", "dien tu", "linh kien", "in an", "duoc pham", "hoa chat", "phu tung")),
    ("Thương mại", ("thuong mai", " tm ", "tmdv", "tm&dv", "tm-dv", "tm & dv", "tm va dv", "sxtm", "sx&tm", "sx-tm", "sx & tm", "sx va tm", "phan phoi", "xuat nhap khau", "xnk", "sieu thi", "ban buon", "ban le", "vat tu", "thiet bi", "kim khi", "o to", "xe may", "kinh doanh", "xang dau", "dau khi", "vang bac", "dien may", "thoi trang", "home")),
    ("Xây dựng", ("xay dung", " xd ", "xdtm", "thi cong", "kien truc", "xay lap", "ha tang", "cau duong", "san lap", "dien nuoc", "co dien", "vat lieu xay dung", "vlxd")),
    ("Bất động sản", ("bat dong san", "bds", "dia oc", "nha dat", "do thi", "khu cong nghiep", "cho thue")),
    ("Logistics", ("logistics", "giao nhan", "kho van", "kho bai", "forwarding", "chuyen phat")),
    ("Vận tải", ("van tai", "xe khach", "taxi", "van chuyen", "tau bien", "hang hai", "duong bo", "gara", "garage")),
    ("Công nghệ & CNTT", ("cong nghe", "phan mem", "cntt", "software", "truyen thong", "vien thong", "so hoa", "quang cao", "digital", "media", "studio", " it ")),
    ("Năng lượng", ("nang luong", "dien mat troi", "dien luc", "solar", "nhiet dien", "khai thac dien")),
    ("Môi trường", ("moi truong", "xu ly rac", "cap nuoc", "nuoc sach", "tai che", "ve sinh")),
    ("Nông nghiệp", ("nong nghiep", "nong san", "chan nuoi", "thuy san", "lam nghiep", "trong trot", "phan bon", "giong cay")),
    ("Giáo dục & Y tế", ("giao duc", "dao tao", "ngoai ngu", "du hoc", "y te", "phong kham", "benh vien", "nha khoa", "duoc ")),
    ("Dịch vụ", ("dich vu", " dv ", "tmdv", "tm&dv", "tm-dv", "tm & dv", "tm va dv", "dvbv", "du lich", "tour", "khach san", "nha hang", "am thuc", "su kien", "ke toan", "tu van", "luat", "bao ve", "giat la", "spa", "tham my", "tai chinh", "thiet ke")),
]


def infer_sectors_from_text(text: str, primary: str = "") -> list[str]:
    norm = f" {normalize_vi(text)} "
    found: list[str] = []
    if primary and primary != "Chưa xác định":
        found.append(primary)
    for sector, kws in KEYWORD_SECTORS:
        if sector in found:
            continue
        if any(kw in norm for kw in kws):
            found.append(sector)
    if not found:
        return ["Chưa xác định"]
    return found[:5]


# ---------------------------------------------------------------------------
# HTTP Fetching & Parsing
# ---------------------------------------------------------------------------

def fetch_url(url: str, timeout: int = 12, retries: int = 2) -> str | None:
    global DETAIL_BLOCKED
    for attempt in range(retries):
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml",
                "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.7",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode("utf-8", "ignore")
        except urllib.error.HTTPError as exc:
            if exc.code in (403, 429):
                with STOP_LOCK:
                    DETAIL_BLOCKED = True
                log(f"  [HTTP {exc.code}] {url} — dừng gọi chi tiết để tôn trọng máy chủ.")
                return None
            if exc.code >= 500 and attempt < retries - 1:
                time.sleep(1.0)
                continue
            return None
        except Exception:
            if attempt < retries - 1:
                time.sleep(0.8)
                continue
            return None
    return None


def strip_tags(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw)
    txt = html.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def parse_ward_page(html_text: str) -> tuple[list[dict[str, Any]], int]:
    max_page = max((int(x) for x in re.findall(r"trang-(\d+)/", html_text)), default=1)
    items: list[dict[str, Any]] = []
    blocks = html_text.split('<div class="company-item">')[1:]
    for blk in blocks:
        link_m = re.search(r'<a[^>]+href="(https://infodoanhnghiep\.com/thong-tin/[^"]+)"[^>]*>(.*?)</a>', blk, re.S)
        if not link_m:
            continue
        url = html.unescape(link_m.group(1)).strip()
        name = strip_tags(link_m.group(2))
        mst_m = re.search(r"Mã số thuế:\s*([0-9]{10}(?:-[0-9]{3})?)", blk)
        if not mst_m:
            continue
        tax_code = mst_m.group(1).strip()
        addr_m = re.search(r"Địa chỉ:\s*(.*?)</p>", blk, re.S)
        address = strip_tags(addr_m.group(1)) if addr_m else ""
        if not name or not tax_code:
            continue
        items.append(
            {
                "name": name,
                "tax_code": tax_code,
                "address": address,
                "url": url,
            }
        )
    return items, max_page


def parse_detail_page(html_text: str) -> dict[str, Any]:
    inactive = False
    status_m = re.search(r"Tình trạng người nộp thuế:</div>\s*<div[^>]*>(.*?)</div>", html_text, re.S)
    if status_m:
        st_norm = normalize_vi(strip_tags(status_m.group(1)))
        if any(bad in st_norm for bad in ("ngung hoat dong", "da giai the", "dong ma so thue", "khong hoat dong")):
            inactive = True

    vsic_rows: list[tuple[str, str, bool]] = []
    idx = html_text.find("nnkd-table")
    if idx >= 0:
        end = html_text.find("</div>\n", idx + 4000)
        chunk = html_text[idx: idx + 8000 if end < 0 else min(end, idx + 8000)]
        pairs = re.findall(
            r'responsive-table-cell-head">(\d{4})</div>\s*<div class="responsive-table-cell">(.*?)</div>',
            chunk,
            re.S,
        )
        for code, raw_desc in pairs:
            desc = strip_tags(raw_desc)
            is_primary = "(ngành chính)" in desc.lower() or "nganh chinh" in normalize_vi(desc)
            desc_clean = re.sub(r"\s*\(Ngành chính\)\s*", "", desc, flags=re.I).strip()
            vsic_rows.append((code, desc_clean, is_primary))

    primary_code = ""
    primary_desc = ""
    sectors: list[str] = []
    for code, desc, is_pri in vsic_rows:
        sec = vsic_to_sector(code)
        if is_pri and not primary_code:
            primary_code = code
            primary_desc = desc
            if sec != "Chưa xác định":
                sectors.insert(0, sec)
        elif sec != "Chưa xác định" and sec not in sectors:
            sectors.append(sec)

    if not primary_code and vsic_rows:
        primary_code, primary_desc, _ = vsic_rows[0]
        sec = vsic_to_sector(primary_code)
        if sec != "Chưa xác định" and sec not in sectors:
            sectors.insert(0, sec)

    return {
        "inactive": inactive,
        "vsic_primary": f"{primary_code} – {primary_desc}" if primary_code and primary_desc else primary_code,
        "vsic_count": len(vsic_rows),
        "sectors": sectors[:5],
    }


def main() -> int:
    global DETAIL_BLOCKED
    parser = argparse.ArgumentParser(description="Crawl mở rộng & phân ngành đa lĩnh vực doanh nghiệp Hưng Yên.")
    parser.add_argument("--per-ward", type=int, default=16, help="Số DN mới tối đa mỗi xã/phường")
    parser.add_argument("--detail-limit", type=int, default=1800, help="Số trang chi tiết tối đa để bóc VSIC")
    parser.add_argument("--refresh", action="store_true")
    args = parser.parse_args()

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    wards, wards_by_code, wards_by_norm = load_wards(WARDS_PATH)
    log(f"Đã nạp {len(wards)} xã/phường từ wards.geojson")

    # 1. Giữ nguyên 240 doanh nghiệp hiện có & bổ sung sectors[]
    existing_fc = json.loads(COMPANIES_PATH.read_text(encoding="utf-8-sig"))
    existing_features: list[dict[str, Any]] = []
    seen_tax: set[str] = set()
    seen_ids: set[str] = set()
    existing_ward_counts: Counter = Counter()

    for feat in existing_fc.get("features", []):
        props = dict(feat.get("properties") or {})
        cid = str(props.get("company_id") or "").strip()
        tax = str(props.get("tax_code") or "").strip()
        if not cid or cid in seen_ids:
            continue
        if tax and tax in seen_tax:
            continue
        if tax:
            seen_tax.add(tax)
        seen_ids.add(cid)
        pri = str(props.get("sector") or "").strip()
        if not pri:
            pri = "Chưa xác định"
            props["sector"] = pri
        rich_text = f"{props.get('sector_detail', '')} {props.get('name', '')}"
        sectors = infer_sectors_from_text(rich_text, pri if pri != "Chưa xác định" else "")
        if pri != "Chưa xác định" and sectors[0] != pri:
            sectors = [pri] + [s for s in sectors if s != pri]
        props["sectors"] = sectors[:5]
        props["multi_sector"] = len(props["sectors"]) > 1
        wc = str(props.get("ward_code") or "").strip()
        if wc:
            existing_ward_counts[wc] += 1
        existing_features.append(
            {
                "type": "Feature",
                "properties": props,
                "geometry": feat["geometry"],
            }
        )
    log(f"Giữ nguyên {len(existing_features)} doanh nghiệp gốc (đã gắn sectors đa lĩnh vực)")

    # 2. Lấy danh sách 104 URL xã/phường
    ward_urls_cache = CACHE_DIR / "ward_urls.json"
    if ward_urls_cache.exists() and not args.refresh:
        ward_urls = json.loads(ward_urls_cache.read_text(encoding="utf-8"))
    else:
        home_html = fetch_url(PROVINCE_URL, timeout=15)
        if not home_html:
            log("[LỖI] Không truy cập được trang tỉnh infodoanhnghiep.com/Hung-Yen/")
            return 1
        ward_urls = sorted(
            set(re.findall(r'href="(https://infodoanhnghiep\.com/Hung-Yen/(?:Phuong|Xa)-[^"/]+/)"', home_html))
        )
        ward_urls_cache.write_text(json.dumps(ward_urls, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"Tìm thấy {len(ward_urls)} trang xã/phường trên infodoanhnghiep.com")

    # 3. Crawl trang 1 của cả 104 xã/phường (cache từng xã)
    def slug_to_ward(url: str) -> dict[str, Any] | None:
        slug = url.rstrip("/").rsplit("/", 1)[-1]
        norm = normalize_vi(slug.replace("-", " "))
        if norm in wards_by_norm:
            return wards_by_norm[norm]
        # Thử khớp bỏ tiền tố hoặc gần đúng
        for k, w in wards_by_norm.items():
            if k == norm or k.replace(" ", "") == norm.replace(" ", ""):
                return w
        return None

    def load_or_fetch_ward(url: str) -> tuple[str, dict[str, Any] | None, list[dict[str, Any]], int]:
        slug = url.rstrip("/").rsplit("/", 1)[-1]
        cfile = CACHE_DIR / f"ward_{slug}.json"
        w = slug_to_ward(url)
        if cfile.exists() and not args.refresh:
            d = json.loads(cfile.read_text(encoding="utf-8"))
            return url, w, d.get("items", []), d.get("max_page", 1)
        body = fetch_url(url, timeout=12)
        if not body:
            return url, w, [], 0
        items, max_page = parse_ward_page(body)
        cfile.write_text(json.dumps({"url": url, "max_page": max_page, "items": items}, ensure_ascii=False), encoding="utf-8")
        time.sleep(0.15)
        return url, w, items, max_page

    candidates: list[dict[str, Any]] = []
    unmatched_urls: list[str] = []
    ward_est_pages: dict[str, int] = {}

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for url, w, items, max_page in ex.map(load_or_fetch_ward, ward_urls):
            if w is None:
                unmatched_urls.append(url)
                continue
            ward_est_pages[w["ward_code"]] = max_page
            picked = 0
            for it in items:
                tax = it["tax_code"]
                if tax in seen_tax:
                    continue
                seen_tax.add(tax)
                candidates.append(
                    {
                        **it,
                        "ward_code": w["ward_code"],
                        "ward_name": w["ward_name"],
                    }
                )
                picked += 1
                if picked >= args.per_ward:
                    break

    log(f"Đã thu thập {len(candidates)} ứng viên DN mới từ {len(ward_est_pages)}/104 xã/phường (unmatched URL: {len(unmatched_urls)})")
    if unmatched_urls:
        log(f"  Unmatched sample: {unmatched_urls[:5]}")

    # 4. Bóc tách chi tiết ngành VSIC (đa lĩnh vực) với cache
    detail_cache_path = CACHE_DIR / "details_vsic.json"
    details_cache: dict[str, dict[str, Any]] = {}
    if detail_cache_path.exists() and not args.refresh:
        details_cache = json.loads(detail_cache_path.read_text(encoding="utf-8"))

    to_fetch = [c for c in candidates[: args.detail_limit] if c["tax_code"] not in details_cache]
    log(f"Đang bóc tách VSIC chi tiết cho {len(to_fetch)} DN (cache sẵn: {len(details_cache)})...")

    def fetch_detail(cand: dict[str, Any]) -> tuple[str, dict[str, Any] | None]:
        if DETAIL_BLOCKED:
            return cand["tax_code"], None
        body = fetch_url(cand["url"], timeout=10, retries=1)
        if not body:
            return cand["tax_code"], None
        return cand["tax_code"], parse_detail_page(body)

    fetched_ok = 0
    if to_fetch:
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
            futures = [ex.submit(fetch_detail, c) for c in to_fetch]
            for idx, fut in enumerate(concurrent.futures.as_completed(futures), 1):
                tax, parsed = fut.result()
                if parsed is not None:
                    details_cache[tax] = parsed
                    fetched_ok += 1
                if idx % 200 == 0 or idx == len(to_fetch):
                    log(f"  tiến độ chi tiết: {idx}/{len(to_fetch)} (OK: {fetched_ok}, blocked={DETAIL_BLOCKED})")
                    detail_cache_path.write_text(json.dumps(details_cache, ensure_ascii=False), encoding="utf-8")

    # 5. Ghép thành Feature GeoJSON chuẩn schema + trải đều trong polygon xã
    new_features: list[dict[str, Any]] = []
    skipped_inactive = 0
    ward_spread_idx: Counter = Counter()

    for idx, c in enumerate(candidates, 1):
        det = details_cache.get(c["tax_code"]) or {}
        if det.get("inactive"):
            skipped_inactive += 1
            continue
        vsic_sectors = [s for s in (det.get("sectors") or []) if s and s != "Chưa xác định"]
        if vsic_sectors:
            sectors = vsic_sectors
        else:
            sectors = infer_sectors_from_text(c["name"])
        primary_sector = sectors[0] if sectors else "Chưa xác định"

        wc = c["ward_code"]
        w = wards_by_code[wc]
        lng, lat = place_in_ward(w, existing_ward_counts[wc] + ward_spread_idx[wc])
        ward_spread_idx[wc] += 1

        cid = f"hy_{idx:04d}"
        while cid in seen_ids:
            cid = f"hy_{idx:04d}_{ward_spread_idx[wc]}"
        seen_ids.add(cid)

        props: dict[str, Any] = {
            "company_id": cid,
            "name": c["name"],
            "tax_code": c["tax_code"],
            "sector": primary_sector,
            "sectors": sectors,
            "multi_sector": len(sectors) > 1,
            "address": c["address"] or f"{c['ward_name']}, Tỉnh Hưng Yên",
            "ward_code": wc,
            "ward_name": c["ward_name"],
            "geocode_status": "approximate",
            "geocode_precision": "ward_level",
            "coordinate_method": "ward_interior_spread",
            "registry_status": "active",
            "source": SOURCE_LABEL,
            "source_url": c["url"],
        }
        if det.get("vsic_primary"):
            props["vsic_primary"] = det["vsic_primary"]
        if det.get("vsic_count"):
            props["vsic_count"] = det["vsic_count"]

        new_features.append(
            {
                "type": "Feature",
                "properties": props,
                "geometry": {"type": "Point", "coordinates": [lng, lat]},
            }
        )

    all_features = existing_features + new_features
    out_fc = {"type": "FeatureCollection", "name": "companies", "features": all_features}
    tmp = COMPANIES_PATH.with_suffix(".geojson.tmp")
    tmp.write_text(json.dumps(out_fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(COMPANIES_PATH)

    # Thống kê
    sector_counter: Counter = Counter()
    primary_counter: Counter = Counter()
    wards_covered = set()
    multi_cnt = 0
    vsic_cnt = 0
    for f in all_features:
        p = f["properties"]
        primary_counter[p.get("sector")] += 1
        for s in p.get("sectors", []):
            sector_counter[s] += 1
        if p.get("multi_sector"):
            multi_cnt += 1
        if p.get("vsic_primary"):
            vsic_cnt += 1
        if p.get("ward_code"):
            wards_covered.add(p["ward_code"])

    size_bytes = COMPANIES_PATH.stat().st_size
    summary = {
        "total_companies": len(all_features),
        "preserved_curated": len(existing_features),
        "added_from_crawl": len(new_features),
        "skipped_inactive": skipped_inactive,
        "wards_covered": f"{len(wards_covered)}/{len(wards)}",
        "multi_sector_companies": multi_cnt,
        "with_vsic_detail": vsic_cnt,
        "detail_blocked": DETAIL_BLOCKED,
        "size_bytes": size_bytes,
        "size_mib": round(size_bytes / (1024 * 1024), 2),
        "by_primary_sector": dict(primary_counter.most_common()),
        "by_multi_sector_tags": dict(sector_counter.most_common()),
    }
    log("=== KẾT QUẢ CRAWL & MỞ RỘNG DOANH NGHIỆP ===")
    log(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
