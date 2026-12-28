#!/usr/bin/env python3
"""Thu thập mở rộng, làm sạch và gắn xã/phường cho dữ liệu PoI tỉnh Hưng Yên.

Chỉ sử dụng thư viện chuẩn Python 3 (không phụ thuộc requests/shapely).

Cách dùng:
    python scripts/crawl_enrich_pois.py
    python scripts/crawl_enrich_pois.py --dry-run
    python scripts/crawl_enrich_pois.py --tile-size 0.25 --pause 1.5
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parents[1]
WARDS_PATH = REPO_ROOT / "data" / "processed" / "wards.geojson"
POIS_PATH = REPO_ROOT / "data" / "processed" / "pois.geojson"
CACHE_DIR = REPO_ROOT / "data" / "raw" / "_overpass_cache"

ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

USER_AGENT = "HungYen-MarketResearch-PoI-Enrich/2.0 (academic project; OpenStreetMap)"

NOISE_RAW_TYPES = {
    "amenity=bench",
    "amenity=waste_basket",
    "amenity=waste_disposal",
    "amenity=recycling",
    "amenity=toilets",
    "amenity=drinking_water",
    "amenity=fountain",
    "amenity=shelter",
    "amenity=vending_machine",
    "amenity=parking_space",
    "amenity=outdoor_seating",
    "amenity=picnic_table",
    "amenity=bbq",
    "amenity=clock",
    "amenity=post_box",
    "amenity=telephone",
    "amenity=bicycle_parking",
    "amenity=watering_place",
    "leisure=outdoor_seating",
    "leisure=picnic_table",
    "leisure=bbq",
}

NOISE_VALUES = {t.split("=", 1)[1] for t in NOISE_RAW_TYPES}

EDUCATION_AMENITIES = {
    "school",
    "university",
    "college",
    "kindergarten",
    "library",
    "language_school",
    "driving_school",
    "training",
    "music_school",
    "prep_school",
    "research_institute",
}
EDUCATION_BUILDINGS = {"school", "university", "college", "kindergarten"}

HEALTH_AMENITIES = {
    "hospital",
    "clinic",
    "pharmacy",
    "doctors",
    "dentist",
    "veterinary",
    "nursing_home",
}
HEALTH_BUILDINGS = {"hospital"}

FOOD_AMENITIES = {
    "restaurant",
    "cafe",
    "fast_food",
    "bar",
    "pub",
    "bakery",
    "ice_cream",
    "food_court",
    "biergarten",
    "nightclub",
}

RETAIL_AMENITIES = {
    "supermarket",
    "convenience",
    "marketplace",
    "bank",
    "atm",
    "car_wash",
    "car_rental",
    "bureau_de_change",
    "money_transfer",
    "payment_centre",
    "payment_terminal",
    "internet_cafe",
}
RETAIL_BUILDINGS = {"commercial", "retail", "supermarket", "marketplace", "kiosk"}
RETAIL_OFFICES = {
    "company",
    "financial_advisor",
    "financial",
    "consulting",
    "insurance",
    "estate_agent",
    "telecommunication",
    "it",
    "accountant",
    "lawyer",
    "advertising_agency",
    "architect",
    "employment_agency",
    "travel_agent",
    "logistics",
    "security",
    "moving_company",
}

GOVERNMENT_AMENITIES = {
    "townhall",
    "police",
    "post_office",
    "courthouse",
    "fire_station",
    "community_centre",
    "social_facility",
    "public_building",
    "prison",
    "events_venue",
    "public_bath",
}
GOVERNMENT_OFFICES = {
    "government",
    "political_party",
    "administrative",
    "association",
    "ngo",
    "diplomatic",
    "notary",
    "tax_advisor",
    "union",
}
GOVERNMENT_BUILDINGS = {"government", "civic", "public"}

TRANSPORT_AMENITIES = {
    "bus_station",
    "ferry_terminal",
    "fuel",
    "charging_station",
    "parking",
    "taxi",
    "motorcycle_parking",
    "parking_entrance",
    "boat_rental",
}

TOURISM_AMENITIES = {
    "place_of_worship",
    "cinema",
    "theatre",
    "arts_centre",
    "museum",
    "casino",
    "studio",
    "monastery",
}
TOURISM_LEISURE = {
    "park",
    "garden",
    "water_park",
    "stadium",
    "nature_reserve",
    "amusement_arcade",
    "swimming_pool",
    "sports_centre",
    "fitness_centre",
    "playground",
    "pitch",
    "track",
    "fishing",
    "golf_course",
    "resort",
    "beach_resort",
    "marina",
    "dance",
    "bowling_alley",
    "miniature_golf",
}
TOURISM_BUILDINGS = {"hotel", "temple", "cathedral", "church", "shrine", "pagoda"}

CATEGORY_FALLBACK_VI = {
    "education": "Cơ sở giáo dục",
    "health": "Cơ sở y tế",
    "food": "Ăn uống / Giải khát",
    "retail": "Cửa hàng / Dịch vụ",
    "government": "Cơ quan / Công cộng",
    "transport": "Điểm giao thông",
    "tourism": "Du lịch / Văn hóa / Giải trí",
    "other": "Địa điểm khác",
}

SUBTYPE_VI: dict[str, str] = {
    # Education
    "amenity=school": "Trường học",
    "amenity=university": "Trường đại học",
    "amenity=college": "Trường cao đẳng / dạy nghề",
    "amenity=kindergarten": "Trường mầm non",
    "amenity=library": "Thư viện",
    "amenity=language_school": "Trung tâm ngoại ngữ",
    "amenity=driving_school": "Trung tâm dạy lái xe",
    "amenity=training": "Cơ sở đào tạo",
    "amenity=music_school": "Trường / lớp âm nhạc",
    "building=school": "Trường học",
    "building=university": "Trường đại học",
    "building=college": "Trường cao đẳng",
    "building=kindergarten": "Trường mầm non",
    # Health
    "amenity=hospital": "Bệnh viện",
    "amenity=clinic": "Phòng khám",
    "amenity=pharmacy": "Nhà thuốc",
    "amenity=doctors": "Bác sĩ / Phòng mạch",
    "amenity=dentist": "Nha khoa",
    "amenity=veterinary": "Thú y",
    "amenity=nursing_home": "Cơ sở dưỡng lão",
    "healthcare=hospital": "Bệnh viện",
    "healthcare=clinic": "Phòng khám",
    "healthcare=pharmacy": "Nhà thuốc",
    "healthcare=doctor": "Phòng khám bác sĩ",
    "healthcare=dentist": "Nha khoa",
    "healthcare=hospice": "Cơ sở chăm sóc y tế",
    "healthcare=centre": "Trung tâm y tế",
    "healthcare=laboratory": "Phòng xét nghiệm",
    "building=hospital": "Bệnh viện",
    # Food
    "amenity=restaurant": "Nhà hàng",
    "amenity=cafe": "Quán cà phê",
    "amenity=fast_food": "Đồ ăn nhanh",
    "amenity=bar": "Quán bar / Pub",
    "amenity=pub": "Quán pub / bia",
    "amenity=bakery": "Tiệm bánh",
    "amenity=ice_cream": "Quán kem",
    "amenity=food_court": "Khu ẩm thực",
    "amenity=biergarten": "Quán bia ngoài trời",
    "amenity=nightclub": "Câu lạc bộ đêm",
    # Retail & shops & commercial services
    "shop=supermarket": "Siêu thị",
    "shop=convenience": "Cửa hàng tiện lợi",
    "shop=grocery": "Tạp hóa / Thực phẩm",
    "shop=variety_store": "Cửa hàng tổng hợp",
    "shop=general": "Cửa hàng tổng hợp",
    "shop=department_store": "Trung tâm mua sắm",
    "shop=mall": "Trung tâm thương mại",
    "shop=electronics": "Điện tử / Điện máy",
    "shop=mobile_phone": "Điện thoại / Viễn thông",
    "shop=computer": "Máy tính / CNTT",
    "shop=clothes": "Thời trang / Quần áo",
    "shop=shoes": "Giày dép",
    "shop=beauty": "Thẩm mỹ / Mỹ phẩm",
    "shop=cosmetics": "Mỹ phẩm",
    "shop=hairdresser": "Salon tóc",
    "shop=bakery": "Tiệm bánh",
    "shop=butcher": "Thực phẩm tươi sống",
    "shop=seafood": "Hải sản",
    "shop=greengrocer": "Rau củ quả",
    "shop=beverages": "Đồ uống",
    "shop=alcohol": "Cửa hàng đồ uống",
    "shop=wholesale": "Cửa hàng bán buôn",
    "shop=hardware": "Kim khí / Vật tư",
    "shop=doityourself": "Vật liệu xây dựng / DIY",
    "shop=furniture": "Nội thất",
    "shop=houseware": "Gia dụng",
    "shop=motorcycle": "Xe máy / Phụ tùng",
    "shop=motorcycle_repair": "Sửa chữa xe máy",
    "shop=car": "Ô tô / Showroom",
    "shop=car_repair": "Gara ô tô",
    "shop=car_parts": "Phụ tùng ô tô",
    "shop=bicycle": "Xe đạp",
    "shop=jewelry": "Vàng bạc / Trang sức",
    "shop=optician": "Kính mắt",
    "shop=books": "Nhà sách",
    "shop=stationery": "Văn phòng phẩm",
    "shop=florist": "Cửa hàng hoa",
    "shop=gift": "Quà tặng",
    "shop=pet": "Thú cưng",
    "shop=sports": "Đồ thể thao",
    "shop=toys": "Đồ chơi",
    "shop=outdoor": "Thiết bị / Dịch vụ ngoài trời",
    "shop=laundry": "Giặt là",
    "shop=tailor": "Tiệm may",
    "shop=paint": "Cửa hàng sơn",
    "shop=agricultural_engines": "Máy nông nghiệp",
    "shop=agrarian": "Vật tư nông nghiệp",
    "shop=kiosk": "Ki-ốt bán lẻ",
    "shop=yes": "Cửa hàng",
    "amenity=marketplace": "Chợ",
    "amenity=supermarket": "Siêu thị",
    "amenity=convenience": "Cửa hàng tiện lợi",
    "amenity=bank": "Ngân hàng",
    "amenity=atm": "Cây ATM",
    "amenity=car_wash": "Rửa xe",
    "amenity=car_rental": "Thuê xe",
    "amenity=internet_cafe": "Quán Internet / Game",
    "office=company": "Văn phòng doanh nghiệp",
    "office=financial_advisor": "Tư vấn tài chính",
    "office=financial": "Dịch vụ tài chính",
    "office=consulting": "Tư vấn",
    "office=insurance": "Bảo hiểm",
    "office=estate_agent": "Bất động sản",
    "office=telecommunication": "Viễn thông",
    "office=it": "Công nghệ thông tin",
    "office=security": "Dịch vụ bảo vệ",
    "office=logistics": "Logistics / Vận tải",
    "landuse=commercial": "Khu thương mại",
    "landuse=retail": "Khu bán lẻ / Chợ",
    "building=commercial": "Tòa nhà thương mại",
    "building=retail": "Khu bán lẻ",
    "building=supermarket": "Siêu thị",
    "building=marketplace": "Chợ",
    # Government & civic
    "amenity=townhall": "UBND / Trụ sở hành chính",
    "amenity=police": "Công an",
    "amenity=post_office": "Bưu điện",
    "amenity=courthouse": "Tòa án",
    "amenity=fire_station": "Cảnh sát PCCC",
    "amenity=community_centre": "Nhà văn hóa / Sinh hoạt cộng đồng",
    "amenity=social_facility": "Cơ sở xã hội",
    "amenity=public_building": "Công sở",
    "amenity=events_venue": "Trung tâm sự kiện",
    "office=government": "Cơ quan nhà nước",
    "office=political_party": "Trụ sở tổ chức chính trị",
    "office=administrative": "Cơ quan hành chính",
    "office=association": "Hội / Hiệp hội",
    "office=ngo": "Tổ chức xã hội / NGO",
    "building=government": "Cơ quan nhà nước",
    "building=civic": "Công trình công cộng",
    "building=public": "Công trình công cộng",
    # Transport
    "amenity=bus_station": "Bến xe",
    "amenity=ferry_terminal": "Bến đò / Phà",
    "amenity=fuel": "Trạm xăng dầu",
    "amenity=charging_station": "Trạm sạc xe điện",
    "amenity=parking": "Bãi đỗ xe",
    "amenity=motorcycle_parking": "Bãi đỗ xe máy",
    "amenity=taxi": "Điểm đón taxi",
    "highway=bus_stop": "Trạm xe buýt",
    "public_transport=station": "Ga / Bến giao thông",
    "public_transport=platform": "Điểm dừng công cộng",
    "public_transport=stop_position": "Điểm dừng công cộng",
    "railway=station": "Ga đường sắt",
    "railway=halt": "Điểm dừng đường sắt",
    # Tourism / culture / religion / leisure
    "tourism=hotel": "Khách sạn",
    "tourism=motel": "Nhà nghỉ",
    "tourism=guest_house": "Nhà khách / Homestay",
    "tourism=hostel": "Hostel",
    "tourism=attraction": "Điểm tham quan",
    "tourism=artwork": "Công trình nghệ thuật / Di tích",
    "tourism=museum": "Bảo tàng",
    "tourism=viewpoint": "Điểm ngắm cảnh",
    "tourism=information": "Thông tin du lịch",
    "tourism=camp_site": "Khu cắm trại",
    "tourism=picnic_site": "Điểm dã ngoại",
    "tourism=theme_park": "Công viên giải trí",
    "amenity=place_of_worship": "Cơ sở tôn giáo / Đền chùa",
    "amenity=cinema": "Rạp chiếu phim",
    "amenity=theatre": "Nhà hát",
    "amenity=arts_centre": "Trung tâm nghệ thuật",
    "amenity=museum": "Bảo tàng",
    "amenity=casino": "Khu giải trí",
    "leisure=park": "Công viên",
    "leisure=garden": "Vườn hoa",
    "leisure=water_park": "Công viên nước",
    "leisure=stadium": "Sân vận động",
    "leisure=swimming_pool": "Bể bơi",
    "leisure=sports_centre": "Trung tâm thể thao",
    "leisure=fitness_centre": "Phòng tập gym",
    "leisure=playground": "Sân chơi",
    "leisure=pitch": "Sân thể thao",
    "leisure=track": "Đường chạy / Thể thao",
    "leisure=fishing": "Điểm câu cá",
    "leisure=amusement_arcade": "Khu trò chơi điện tử",
    "leisure=nature_reserve": "Khu bảo tồn thiên nhiên",
    "leisure=resort": "Khu nghỉ dưỡng",
    "building=hotel": "Khách sạn",
    "building=temple": "Đền / Chùa",
    "building=cathedral": "Nhà thờ",
    "building=church": "Nhà thờ",
    # Industrial / other
    "landuse=industrial": "Khu / Cụm công nghiệp",
    "building=industrial": "Nhà xưởng / Công nghiệp",
}

TAG_PRIORITY = (
    "amenity",
    "shop",
    "tourism",
    "healthcare",
    "office",
    "historic",
    "craft",
    "leisure",
    "highway",
    "public_transport",
    "railway",
    "landuse",
    "building",
)

RAW_TYPE_KEYS = TAG_PRIORITY


class OverpassTransientError(RuntimeError):
    """Lỗi tạm thời từ Overpass (timeout/5xx/stream ngắt)."""


class OverpassRateLimitError(RuntimeError):
    """Overpass trả 429 liên tục."""


def log(msg: str) -> None:
    print(msg, flush=True)


# ---------------------------------------------------------------------------
# Pure-Python Point-in-Polygon (outer ring + holes) with bbox prefilter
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
                x_intersect = (x2 - x1) * (lat - y1) / denom + x1
                if lng < x_intersect:
                    inside = not inside
        x1, y1 = x2, y2
    return inside


def build_ward_index(wards_path: Path) -> tuple[list[dict[str, Any]], tuple[float, float, float, float]]:
    data = json.loads(wards_path.read_text(encoding="utf-8-sig"))
    index: list[dict[str, Any]] = []
    p_minx = p_miny = float("inf")
    p_maxx = p_maxy = float("-inf")
    for feat in data.get("features", []):
        props = feat.get("properties") or {}
        geom = feat.get("geometry") or {}
        gtype = geom.get("type")
        coords = geom.get("coordinates") or []
        polygons = [coords] if gtype == "Polygon" else coords if gtype == "MultiPolygon" else []
        poly_entries = []
        w_minx = w_miny = float("inf")
        w_maxx = w_maxy = float("-inf")
        for poly in polygons:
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
        p_minx = min(p_minx, w_minx)
        p_miny = min(p_miny, w_miny)
        p_maxx = max(p_maxx, w_maxx)
        p_maxy = max(p_maxy, w_maxy)
        index.append(
            {
                "ward_code": str(props.get("ward_code") or "").strip(),
                "ward_name": str(props.get("name") or "").strip(),
                "bbox": (w_minx, w_miny, w_maxx, w_maxy),
                "polygons": poly_entries,
            }
        )
    return index, (p_minx, p_miny, p_maxx, p_maxy)


def find_ward(lng: float, lat: float, ward_index: list[dict[str, Any]]) -> tuple[str, str] | None:
    for w in ward_index:
        bb = w["bbox"]
        if lng < bb[0] or lng > bb[2] or lat < bb[1] or lat > bb[3]:
            continue
        for pbb, outer, holes in w["polygons"]:
            if lng < pbb[0] or lng > pbb[2] or lat < pbb[1] or lat > pbb[3]:
                continue
            if point_in_ring(lng, lat, outer):
                in_hole = any(point_in_ring(lng, lat, h) for h in holes)
                if not in_hole:
                    return (w["ward_code"], w["ward_name"])
    return None


def make_tiles(
    bbox: tuple[float, float, float, float],
    tile_size: float,
    ward_index: list[dict[str, Any]],
) -> list[tuple[float, float, float, float]]:
    minx, miny, maxx, maxy = bbox
    cols = max(1, math.ceil((maxx - minx) / tile_size))
    rows = max(1, math.ceil((maxy - miny) / tile_size))
    tiles: list[tuple[float, float, float, float]] = []
    for r in range(rows):
        south = miny + r * tile_size
        north = min(maxy, south + tile_size)
        for c in range(cols):
            west = minx + c * tile_size
            east = min(maxx, west + tile_size)
            # Chỉ giữ ô giao với ít nhất 1 bbox xã/phường
            if any(
                not (east < w["bbox"][0] or west > w["bbox"][2] or north < w["bbox"][1] or south > w["bbox"][3])
                for w in ward_index
            ):
                tiles.append((south, west, north, east))
    return tiles


# ---------------------------------------------------------------------------
# Overpass Query & Caching (stdlib urllib)
# ---------------------------------------------------------------------------

def build_query(tile: tuple[float, float, float, float]) -> str:
    s, w, n, e = tile
    b = f"{s:.6f},{w:.6f},{n:.6f},{e:.6f}"
    return (
        "[out:json][timeout:120];\n"
        "(\n"
        f'  nwr["amenity"]({b});\n'
        f'  nwr["shop"]({b});\n'
        f'  nwr["tourism"]({b});\n'
        f'  nwr["office"]({b});\n'
        f'  nwr["healthcare"]({b});\n'
        f'  nwr["leisure"]({b});\n'
        f'  nwr["historic"]({b});\n'
        f'  nwr["craft"]({b});\n'
        f'  nwr["highway"="bus_stop"]({b});\n'
        f'  nwr["public_transport"~"^(station|platform|stop_position)$"]({b});\n'
        f'  nwr["railway"~"^(station|halt)$"]({b});\n'
        f'  nwr["landuse"~"^(industrial|commercial|retail|education)$"]["name"]({b});\n'
        f'  nwr["landuse"="education"]({b});\n'
        f'  nwr["name"~"Trường|THPT|THCS|Tiểu học|Mầm non|Đại học|Cao đẳng|Trung cấp|Học viện|GDTX|Dạy nghề",i]({b});\n'
        f'  nwr["building"~"^(hospital|school|university|college|commercial|retail|industrial|supermarket|hotel|government|civic|public|marketplace|temple|cathedral|church)$"]["name"]({b});\n'
        ");\n"
        "out center;\n"
    )


def tile_key(tile: tuple[float, float, float, float]) -> str:
    raw = ",".join(f"{v:.6f}" for v in tile).encode("ascii")
    return hashlib.sha1(raw).hexdigest()[:12]


def tile_label(tile: tuple[float, float, float, float]) -> str:
    s, w, n, e = tile
    return f"S{s:.3f}_W{w:.3f}_N{n:.3f}_E{e:.3f}"


def cache_path(tile: tuple[float, float, float, float]) -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    return CACHE_DIR / f"pois_v3_{tile_key(tile)}.json"


def split_tile(tile: tuple[float, float, float, float]) -> list[tuple[float, float, float, float]]:
    s, w, n, e = tile
    mlat = (s + n) / 2.0
    mlon = (w + e) / 2.0
    return [
        (s, w, mlat, mlon),
        (s, mlon, mlat, e),
        (mlat, w, n, mlon),
        (mlat, mlon, n, e),
    ]


def request_overpass(query: str, endpoint_idx: int, pause: float) -> tuple[dict[str, Any], int]:
    data = urllib.parse.urlencode({"data": query}).encode("utf-8")
    last_err: Exception | None = None
    # Thử xoay vòng qua các endpoint
    for offset in range(len(ENDPOINTS)):
        idx = (endpoint_idx + offset) % len(ENDPOINTS)
        endpoint = ENDPOINTS[idx]
        req = urllib.request.Request(
            endpoint,
            data=data,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/json",
                "Content-Type": "application/x-www-form-urlencoded; charset=utf-8",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=150) as resp:
                raw = resp.read().decode("utf-8", "replace")
            payload = json.loads(raw)
            if not isinstance(payload, dict):
                raise OverpassTransientError("Phản hồi JSON không hợp lệ")
            remark = str(payload.get("remark") or "")
            if remark and ("timed out" in remark.lower() or "out of memory" in remark.lower()):
                raise OverpassTransientError(f"Overpass remark: {remark[:160]}")
            time.sleep(max(0.0, pause))
            return payload, (idx + 1) % len(ENDPOINTS)
        except urllib.error.HTTPError as exc:
            body = ""
            try:
                body = exc.read().decode("utf-8", "ignore")[:200]
            except Exception:
                pass
            if exc.code == 429:
                log(f"    [429] {endpoint} giới hạn tốc độ; đổi endpoint / chờ 8s...")
                last_err = OverpassRateLimitError(f"HTTP 429 từ {endpoint}")
                time.sleep(8)
                continue
            if exc.code in (500, 502, 503, 504):
                log(f"    [{exc.code}] {endpoint}: {body[:80]}")
                last_err = OverpassTransientError(f"HTTP {exc.code} từ {endpoint}")
                time.sleep(3)
                continue
            raise OverpassTransientError(f"HTTP {exc.code} từ {endpoint}: {body[:120]}") from exc
        except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
            log(f"    [NET] {endpoint}: {type(exc).__name__}: {str(exc)[:100]}")
            last_err = OverpassTransientError(str(exc))
            time.sleep(3)
            continue
    if isinstance(last_err, OverpassRateLimitError):
        raise last_err
    raise OverpassTransientError(str(last_err or "Tất cả endpoint Overpass thất bại"))


def fetch_tile(
    tile: tuple[float, float, float, float],
    ward_index: list[dict[str, Any]],
    endpoint_idx: int,
    pause: float,
    refresh: bool,
    depth: int = 0,
    max_depth: int = 2,
) -> tuple[list[dict[str, Any]], int]:
    cfile = cache_path(tile)
    if cfile.exists() and not refresh:
        payload = json.loads(cfile.read_text(encoding="utf-8"))
        elems = payload.get("elements") or []
        log(f"  [CACHE] {tile_label(tile)} -> {len(elems)} elements")
        return elems, endpoint_idx

    query = build_query(tile)
    log(f"  [GET] {tile_label(tile)} (depth={depth})")
    try:
        payload, next_idx = request_overpass(query, endpoint_idx, pause)
        cfile.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        elems = payload.get("elements") or []
        log(f"  [OK]  {tile_label(tile)} -> {len(elems)} elements")
        return elems, next_idx
    except (OverpassTransientError, OverpassRateLimitError) as exc:
        if depth >= max_depth:
            raise RuntimeError(f"Thất bại ở ô {tile_label(tile)} sau depth={max_depth}: {exc}") from exc
        log(f"  [SPLIT] {tile_label(tile)} ({exc}) -> chia 4 ô con")
        time.sleep(4)
        all_elems: list[dict[str, Any]] = []
        next_idx = endpoint_idx
        for sub in split_tile(tile):
            s, w, n, e = sub
            intersects = any(
                not (e < wi["bbox"][0] or w > wi["bbox"][2] or n < wi["bbox"][1] or s > wi["bbox"][3])
                for wi in ward_index
            )
            if not intersects:
                continue
            sub_elems, next_idx = fetch_tile(sub, ward_index, next_idx, pause, refresh, depth + 1, max_depth)
            all_elems.extend(sub_elems)
        cfile.write_text(
            json.dumps({"elements": all_elems, "remark": "subtiles"}, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        return all_elems, next_idx


# ---------------------------------------------------------------------------
# Normalization, Noise Filtering & Vietnamese Enrichment
# ---------------------------------------------------------------------------

def pick_name(tags: dict[str, Any]) -> str:
    for key in ("name:vi", "name", "official_name", "brand", "operator", "alt_name"):
        val = tags.get(key)
        if val is not None and str(val).strip():
            return str(val).strip()
    return ""


def pick_raw_type(tags: dict[str, Any]) -> str:
    for key in RAW_TYPE_KEYS:
        val = tags.get(key)
        if val is not None and str(val).strip():
            return f"{key}={str(val).strip()}"
    return "unknown"


def is_noise_poi(raw_type: str, name: str, brand: str = "", operator: str = "") -> bool:
    if name or brand or operator:
        return False
    if raw_type in NOISE_RAW_TYPES:
        return True
    if "=" in raw_type:
        k, v = raw_type.split("=", 1)
        if k in ("amenity", "leisure") and v in NOISE_VALUES:
            return True
    return False


SCHOOL_NAME_KW = (
    "trường ",
    "truong ",
    "thpt",
    "thcs",
    "tiểu học",
    "tieu hoc",
    "mầm non",
    "mam non",
    "mẫu giáo",
    "mau giao",
    "đại học",
    "dai hoc",
    "cao đẳng",
    "cao dang",
    "trung cấp",
    "trung cap",
    "học viện",
    "hoc vien",
    "gdtx",
    "giáo dục thường xuyên",
    "dạy nghề",
)
NON_SCHOOL_KW = (
    "công ty",
    "cong ty",
    "cty",
    "tnhh",
    "cổ phần",
    "cửa hàng",
    "shop",
    "quán",
    "quan ",
    "cafe",
    "nhà thuốc",
    "bãi xe",
    "ngõ ",
    "đường ",
    "khu ",
    "hiệu thuốc",
)


def is_school_by_name(name: str, tags: dict[str, Any]) -> bool:
    if tags.get("landuse") == "education":
        return True
    low = (name or "").lower().strip()
    if not low:
        return False
    if any(bad in low for bad in NON_SCHOOL_KW):
        return False
    return any(kw in low for kw in SCHOOL_NAME_KW)


def classify_edu_level(tags: dict[str, Any], name: str, raw_type: str) -> tuple[str, str]:
    amenity = str(tags.get("amenity") or "").strip().lower()
    building = str(tags.get("building") or "").strip().lower()
    low = (name or "").lower()
    if (
        amenity in ("university", "college")
        or building in ("university", "college")
        or any(k in low for k in ("đại học", "dai hoc", "cao đẳng", "cao dang", "học viện", "hoc vien", "trung cấp", "trung cap", "dạy nghề", "cao đẳng nghề"))
    ):
        return ("higher_ed", "Đại học / Cao đẳng / Dạy nghề")
    if any(k in low for k in ("thpt", "trung học phổ thông", "trung hoc pho thong", "cấp 3", "gdtx", "giáo dục thường xuyên")):
        return ("high_school", "Trường THPT / GDTX")
    if any(k in low for k in ("thcs", "trung học cơ sở", "trung hoc co so", "cấp 2")):
        return ("secondary", "Trường THCS")
    if any(k in low for k in ("tiểu học", "tieu hoc", "cấp 1")):
        return ("primary", "Trường Tiểu học")
    if (
        amenity == "kindergarten"
        or building == "kindergarten"
        or any(k in low for k in ("mầm non", "mam non", "mẫu giáo", "mau giao", "nhà trẻ"))
    ):
        return ("preschool", "Trường Mầm non")
    return ("other_edu", SUBTYPE_VI.get(raw_type, "Cơ sở giáo dục / Đào tạo"))


def classify_poi_from_tags(tags: dict[str, Any]) -> str:
    amenity = str(tags.get("amenity") or "").strip().lower()
    shop = str(tags.get("shop") or "").strip().lower()
    tourism = str(tags.get("tourism") or "").strip().lower()
    office = str(tags.get("office") or "").strip().lower()
    healthcare = str(tags.get("healthcare") or "").strip().lower()
    leisure = str(tags.get("leisure") or "").strip().lower()
    historic = str(tags.get("historic") or "").strip().lower()
    craft = str(tags.get("craft") or "").strip().lower()
    highway = str(tags.get("highway") or "").strip().lower()
    pt = str(tags.get("public_transport") or "").strip().lower()
    railway = str(tags.get("railway") or "").strip().lower()
    landuse = str(tags.get("landuse") or "").strip().lower()
    building = str(tags.get("building") or "").strip().lower()

    if amenity in EDUCATION_AMENITIES or building in EDUCATION_BUILDINGS or landuse == "education":
        return "education"
    if amenity in HEALTH_AMENITIES or healthcare or building in HEALTH_BUILDINGS:
        return "health"
    if amenity in FOOD_AMENITIES:
        return "food"
    if amenity in TRANSPORT_AMENITIES or highway == "bus_stop" or pt or railway in ("station", "halt"):
        return "transport"
    if amenity in GOVERNMENT_AMENITIES or office in GOVERNMENT_OFFICES or building in GOVERNMENT_BUILDINGS:
        return "government"
    if tourism or historic or amenity in TOURISM_AMENITIES or leisure in TOURISM_LEISURE or building in TOURISM_BUILDINGS:
        return "tourism"
    if (
        shop
        or amenity in RETAIL_AMENITIES
        or craft
        or landuse in ("commercial", "retail")
        or building in RETAIL_BUILDINGS
        or office in RETAIL_OFFICES
    ):
        return "retail"
    if is_school_by_name(pick_name(tags), tags):
        return "education"
    return "other"


def classify_poi_from_raw(raw_type: str, existing_cat: str = "other") -> str:
    if not raw_type or "=" not in raw_type:
        return existing_cat if existing_cat in CATEGORY_FALLBACK_VI else "other"
    k, v = raw_type.split("=", 1)
    return classify_poi_from_tags({k.strip(): v.strip()})


def get_subtype_vi(raw_type: str, category: str) -> str:
    if raw_type in SUBTYPE_VI:
        return SUBTYPE_VI[raw_type]
    if "=" in raw_type:
        k, v = raw_type.split("=", 1)
        if k == "historic":
            return "Di tích lịch sử"
        if k == "craft":
            return "Cơ sở nghề / Xưởng"
        if k == "shop":
            return "Cửa hàng bán lẻ"
        if k == "tourism":
            return "Điểm du lịch / Lưu trú"
        if k == "healthcare":
            return "Cơ sở y tế"
        if k == "office":
            return "Văn phòng / Cơ quan"
        if k == "leisure":
            return "Tiện ích giải trí / Thể thao"
    return CATEGORY_FALLBACK_VI.get(category, "Địa điểm khác")


def build_address(tags: dict[str, Any] | None, existing_addr: str | None, ward_name: str) -> str:
    base = ""
    if tags:
        full = str(tags.get("addr:full") or "").strip()
        if full:
            base = full
        else:
            parts = []
            for key in ("addr:housenumber", "addr:street", "addr:place", "addr:suburb", "addr:city"):
                val = str(tags.get(key) or "").strip()
                if val and val not in parts:
                    parts.append(val)
            base = ", ".join(parts)
    if not base and existing_addr and str(existing_addr).strip():
        base = str(existing_addr).strip()

    if base:
        low = base.lower()
        suffix_parts = []
        if ward_name and ward_name.lower().replace("phường ", "").replace("xã ", "") not in low:
            suffix_parts.append(ward_name)
        if "hưng yên" not in low:
            suffix_parts.append("Tỉnh Hưng Yên")
        if suffix_parts:
            return f"{base}, {', '.join(suffix_parts)}"
        return base
    return f"{ward_name}, Tỉnh Hưng Yên" if ward_name else "Tỉnh Hưng Yên"


def extract_point(element: dict[str, Any]) -> tuple[float, float] | None:
    if element.get("type") == "node":
        lat, lon = element.get("lat"), element.get("lon")
    else:
        center = element.get("center") or {}
        lat, lon = center.get("lat"), center.get("lon")
    if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
        return None
    return (round(float(lon), 6), round(float(lat), 6))


def optional_meta(tags: dict[str, Any]) -> dict[str, str]:
    meta: dict[str, str] = {}
    phone = str(tags.get("phone") or tags.get("contact:phone") or "").strip()
    website = str(tags.get("website") or tags.get("contact:website") or "").strip()
    hours = str(tags.get("opening_hours") or "").strip()
    brand = str(tags.get("brand") or "").strip()
    operator = str(tags.get("operator") or "").strip()
    if phone:
        meta["phone"] = phone
    if website:
        meta["website"] = website
    if hours:
        meta["opening_hours"] = hours
    if brand:
        meta["brand"] = brand
    if operator:
        meta["operator"] = operator
    return meta


def main() -> int:
    parser = argparse.ArgumentParser(description="Crawl mở rộng và làm giàu PoI tỉnh Hưng Yên (stdlib only).")
    parser.add_argument("--tile-size", type=float, default=0.25)
    parser.add_argument("--pause", type=float, default=1.5)
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--max-depth", type=int, default=2)
    args = parser.parse_args()

    ward_index, p_bbox = build_ward_index(WARDS_PATH)
    log(f"Đã nạp {len(ward_index)} xã/phường | bbox={tuple(round(v, 4) for v in p_bbox)}")
    tiles = make_tiles(p_bbox, args.tile_size, ward_index)
    log(f"Số ô truy vấn (tile_size={args.tile_size}): {len(tiles)}")

    if args.dry_run:
        for i, t in enumerate(tiles, 1):
            log(f"  {i:2d}. {tile_label(t)}")
        return 0

    # Đọc PoI cũ để merge không mất dữ liệu
    old_features: dict[str, dict[str, Any]] = {}
    if POIS_PATH.exists():
        old_fc = json.loads(POIS_PATH.read_text(encoding="utf-8-sig"))
        for f in old_fc.get("features", []):
            props = f.get("properties") or {}
            oid = str(props.get("osm_id") or "").strip()
            if oid:
                old_features[oid] = f
    log(f"PoI hiện có trước khi crawl: {len(old_features)}")

    # Crawl tuần tự các ô
    unique_elems: dict[str, dict[str, Any]] = {}
    endpoint_idx = 0
    for idx, tile in enumerate(tiles, 1):
        log(f"[TILE {idx}/{len(tiles)}] {tile_label(tile)}")
        elems, endpoint_idx = fetch_tile(tile, ward_index, endpoint_idx, args.pause, args.refresh, 0, args.max_depth)
        for el in elems:
            et = el.get("type")
            eid = el.get("id")
            if not et or eid is None:
                continue
            key = f"{et}/{eid}"
            prev = unique_elems.get(key)
            if prev is None or len(el.get("tags") or {}) > len(prev.get("tags") or {}):
                unique_elems[key] = el

    log(f"Tổng OSM elements duy nhất từ crawl mới: {len(unique_elems)}")

    features_by_id: dict[str, dict[str, Any]] = {}
    skipped_outside = 0
    skipped_noise = 0

    for oid, el in unique_elems.items():
        tags = el.get("tags") or {}
        pt = extract_point(el)
        if pt is None:
            continue
        lng, lat = pt
        ward = find_ward(lng, lat, ward_index)
        if ward is None:
            skipped_outside += 1
            continue
        ward_code, ward_name = ward
        raw_type = pick_raw_type(tags)
        name = pick_name(tags)
        brand = str(tags.get("brand") or "").strip()
        operator = str(tags.get("operator") or "").strip()
        if is_noise_poi(raw_type, name, brand, operator):
            skipped_noise += 1
            continue
        category = classify_poi_from_tags(tags)
        if category == "education":
            edu_level, subtype_vi = classify_edu_level(tags, name, raw_type)
        else:
            edu_level = None
            subtype_vi = get_subtype_vi(raw_type, category)
        address = build_address(tags, None, ward_name)
        props: dict[str, Any] = {
            "osm_id": oid,
            "name": name,
            "category": category,
            "raw_type": raw_type,
            "subtype_vi": subtype_vi,
            "ward_code": ward_code,
            "ward_name": ward_name,
            "address": address,
            "source": "OSM",
        }
        if edu_level:
            props["edu_level"] = edu_level
        props.update(optional_meta(tags))
        features_by_id[oid] = {
            "type": "Feature",
            "properties": props,
            "geometry": {"type": "Point", "coordinates": [lng, lat]},
        }

    # Merge lossless các PoI cũ hợp lệ không nằm trong crawl mới
    merged_from_old = 0
    for oid, feat in old_features.items():
        if oid in features_by_id:
            continue
        geom = feat.get("geometry") or {}
        coords = geom.get("coordinates") or []
        if geom.get("type") != "Point" or len(coords) < 2:
            continue
        lng, lat = round(float(coords[0]), 6), round(float(coords[1]), 6)
        ward = find_ward(lng, lat, ward_index)
        if ward is None:
            continue
        ward_code, ward_name = ward
        old_p = feat.get("properties") or {}
        raw_type = str(old_p.get("raw_type") or "unknown").strip()
        name = str(old_p.get("name") or "").strip()
        if is_noise_poi(raw_type, name):
            continue
        category = classify_poi_from_raw(raw_type, str(old_p.get("category") or "other"))
        if category == "education":
            edu_level, subtype_vi = classify_edu_level({}, name, raw_type)
        else:
            edu_level = None
            subtype_vi = get_subtype_vi(raw_type, category)
        address = build_address(None, old_p.get("address"), ward_name)
        merged_props: dict[str, Any] = {
            "osm_id": oid,
            "name": name,
            "category": category,
            "raw_type": raw_type,
            "subtype_vi": subtype_vi,
            "ward_code": ward_code,
            "ward_name": ward_name,
            "address": address,
            "source": str(old_p.get("source") or "OSM"),
        }
        if edu_level:
            merged_props["edu_level"] = edu_level
        features_by_id[oid] = {
            "type": "Feature",
            "properties": merged_props,
            "geometry": {"type": "Point", "coordinates": [lng, lat]},
        }
        merged_from_old += 1

    all_features = list(features_by_id.values())
    # Sắp xếp ổn định để diff gọn và reproducible
    all_features.sort(key=lambda f: f["properties"]["osm_id"])

    out_fc = {
        "type": "FeatureCollection",
        "name": "pois",
        "features": all_features,
    }
    tmp_path = POIS_PATH.with_suffix(".geojson.tmp")
    tmp_path.write_text(json.dumps(out_fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp_path.replace(POIS_PATH)

    size_bytes = POIS_PATH.stat().st_size
    cat_counts = Counter(f["properties"]["category"] for f in all_features)
    edu_counts = Counter(f["properties"].get("edu_level") for f in all_features if f["properties"]["category"] == "education")
    named_count = sum(1 for f in all_features if f["properties"]["name"])
    ward_covered = len({f["properties"]["ward_code"] for f in all_features})
    has_phone = sum(1 for f in all_features if f["properties"].get("phone"))
    has_website = sum(1 for f in all_features if f["properties"].get("website"))
    has_hours = sum(1 for f in all_features if f["properties"].get("opening_hours"))

    summary = {
        "total_pois": len(all_features),
        "merged_from_old": merged_from_old,
        "skipped_outside_province": skipped_outside,
        "skipped_unnamed_noise": skipped_noise,
        "named_pois": named_count,
        "unnamed_pois": len(all_features) - named_count,
        "wards_covered": f"{ward_covered}/{len(ward_index)}",
        "with_phone": has_phone,
        "with_website": has_website,
        "with_opening_hours": has_hours,
        "size_bytes": size_bytes,
        "size_mib": round(size_bytes / (1024 * 1024), 2),
        "by_category": dict(cat_counts.most_common()),
        "education_levels": dict(edu_counts.most_common()),
    }
    log("=== KẾT QUẢ CRAWL & LÀM GIÀU PoI ===")
    log(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
