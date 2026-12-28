#!/usr/bin/env python3
"""Thu thập roads và PoI từ OpenStreetMap cho tỉnh Hưng Yên.

Cách dùng từ thư mục gốc repository:
    python scripts/fetch_osm.py --dry-run
    python scripts/fetch_osm.py --smoke-test
    python scripts/fetch_osm.py

Mặc định:
- Đọc data/processed/province.geojson làm ranh giới tỉnh.
- Chia bbox tỉnh thành các ô nhỏ, truy vấn Overpass tuần tự.
- Lưu cache/raw response vào data/raw/_overpass_cache/.
- Cắt roads và lọc PoI theo polygon tỉnh bằng Shapely.
- Chỉ khi chạy đầy đủ mới ghi data/processed/roads.geojson và pois.geojson.

Script không cần geopandas; chỉ cần requests và shapely.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable

import requests
from shapely.geometry import GeometryCollection, LineString, MultiLineString, Point, box, shape, mapping
from shapely.validation import make_valid


REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PROVINCE = REPO_ROOT / "data" / "processed" / "province.geojson"
DEFAULT_WARDS = REPO_ROOT / "data" / "processed" / "wards.geojson"
RAW_ROOT = REPO_ROOT / "data" / "raw"
PROCESSED_ROOT = REPO_ROOT / "data" / "processed"
DEFAULT_ENDPOINT = "https://overpass-api.de/api/interpreter"
DEFAULT_TILE_SIZE = 0.30
DEFAULT_PAUSE = 3.0
REQUEST_TIMEOUT = (30, 240)

POI_KEYS = ("amenity", "shop", "tourism", "office", "healthcare", "leisure")

EDUCATION_VALUES = {"school", "university", "college", "kindergarten", "library"}
HEALTH_VALUES = {"hospital", "clinic", "pharmacy", "doctors", "dentist"}
FOOD_VALUES = {"restaurant", "cafe", "fast_food", "bar", "pub", "bakery"}
RETAIL_AMENITY_VALUES = {"supermarket", "convenience", "marketplace"}
GOVERNMENT_VALUES = {"townhall", "police", "post_office", "courthouse"}
TRANSPORT_VALUES = {"bus_station", "fuel", "parking", "ferry_terminal"}


class OverpassTransientError(RuntimeError):
    """Lỗi tạm thời có thể xử lý bằng cách chia nhỏ ô truy vấn."""


class OverpassRateLimitError(RuntimeError):
    """Máy chủ đang giới hạn tần suất; dừng để không tiếp tục gây tải."""


def log(message: str) -> None:
    print(message, flush=True)


def load_feature_collection(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise FileNotFoundError(f"Không tìm thấy {path}. Hãy kiểm tra file ranh giới P1.")
    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
    except Exception as exc:  # noqa: BLE001
        raise ValueError(f"Không đọc được GeoJSON {path}: {exc}") from exc
    if data.get("type") != "FeatureCollection" or not data.get("features"):
        raise ValueError(f"{path} phải là GeoJSON FeatureCollection có ít nhất 1 feature.")
    return data


def load_province_geometry(path: Path):
    data = load_feature_collection(path)
    if len(data["features"]) != 1:
        raise ValueError("province.geojson phải có đúng 1 feature ranh giới tỉnh.")
    geom_json = data["features"][0].get("geometry")
    if not geom_json:
        raise ValueError("Feature province.geojson không có geometry.")
    geom = shape(geom_json)
    if geom.is_empty:
        raise ValueError("Geometry tỉnh đang rỗng.")
    if not geom.is_valid:
        log("[CẢNH BÁO] Polygon tỉnh chưa hợp lệ; đang chạy make_valid để xử lý trong bộ nhớ.")
        geom = make_valid(geom)
    if geom.geom_type not in ("Polygon", "MultiPolygon"):
        raise ValueError(f"Ranh giới tỉnh phải là Polygon/MultiPolygon, hiện là {geom.geom_type}.")
    return geom


def find_smoke_test_point(wards_path: Path, province_geom):
    """Ưu tiên chọn ô có chứa Phường Phố Hiến để so sánh với lần thử thủ công."""
    if wards_path.exists():
        try:
            wards = load_feature_collection(wards_path)
            for feature in wards["features"]:
                props = feature.get("properties") or {}
                name = str(props.get("name", ""))
                if "Phố Hiến" in name:
                    ward_geom = shape(feature["geometry"])
                    return ward_geom.representative_point()
        except Exception as exc:  # noqa: BLE001
            log(f"[CẢNH BÁO] Không đọc được wards để chọn ô test ({exc}); dùng tâm tỉnh.")
    return province_geom.representative_point()


def make_tiles(province_geom, tile_size: float) -> list[tuple[float, float, float, float]]:
    minx, miny, maxx, maxy = province_geom.bounds
    cols = max(1, math.ceil((maxx - minx) / tile_size))
    rows = max(1, math.ceil((maxy - miny) / tile_size))
    tiles: list[tuple[float, float, float, float]] = []
    for row in range(rows):
        south = miny + row * tile_size
        north = min(maxy, south + tile_size)
        for col in range(cols):
            west = minx + col * tile_size
            east = min(maxx, west + tile_size)
            tile_geom = box(west, south, east, north)
            if tile_geom.intersects(province_geom):
                tiles.append((south, west, north, east))
    return tiles


def choose_smoke_tile(tiles, wards_path: Path, province_geom):
    point = find_smoke_test_point(wards_path, province_geom)
    for tile in tiles:
        south, west, north, east = tile
        if box(west, south, east, north).covers(point):
            return tile
    # Fallback: ô có diện tích giao với tỉnh lớn nhất.
    return max(tiles, key=lambda t: box(t[1], t[0], t[3], t[2]).intersection(province_geom).area)


def tile_key(tile: tuple[float, float, float, float]) -> str:
    raw = ",".join(f"{v:.6f}" for v in tile).encode("ascii")
    return hashlib.sha1(raw).hexdigest()[:12]


def tile_label(tile: tuple[float, float, float, float]) -> str:
    south, west, north, east = tile
    return f"S{south:.3f}_W{west:.3f}_N{north:.3f}_E{east:.3f}"


def build_query(kind: str, tile: tuple[float, float, float, float]) -> str:
    south, west, north, east = tile
    bbox_text = f"{south:.6f},{west:.6f},{north:.6f},{east:.6f}"
    if kind == "roads":
        return (
            "[out:json][timeout:180];\n"
            f'way["highway"]({bbox_text});\n'
            "out geom;\n"
        )
    if kind == "pois":
        selectors = "\n".join(f'nwr["{key}"]({bbox_text});' for key in POI_KEYS)
        return (
            "[out:json][timeout:180];\n(\n"
            f"{selectors}\n"
            ");\n"
            "out center;\n"
        )
    raise ValueError(f"Loại dữ liệu không hỗ trợ: {kind}")


def parse_retry_after(value: str | None) -> int:
    if not value:
        return 0
    try:
        return max(0, int(value.strip()))
    except ValueError:
        return 0


def request_overpass(
    session: requests.Session,
    query: str,
    endpoint: str,
    pause: float,
) -> dict[str, Any]:
    """Gửi POST; với 429 chờ ít nhất 60s rồi thử lại đúng một lần."""
    for attempt in range(2):
        try:
            response = session.post(endpoint, data={"data": query}, timeout=REQUEST_TIMEOUT)
        except (
            requests.Timeout,
            requests.ConnectionError,
            requests.exceptions.ChunkedEncodingError,
            requests.exceptions.ContentDecodingError,
        ) as exc:
            # Overpass đôi khi ngắt luồng response khi payload lớn.
            # Đây là lỗi tạm thời: chuyển thành transient để fetch_tile chia nhỏ ô.
            raise OverpassTransientError(str(exc)) from exc
        except requests.RequestException as exc:
            raise RuntimeError(f"Lỗi HTTP khi gọi Overpass: {exc}") from exc

        if response.status_code == 429:
            if attempt == 0:
                wait_seconds = max(60, parse_retry_after(response.headers.get("Retry-After")))
                log(f"[429] Overpass giới hạn truy vấn; chờ {wait_seconds}s rồi thử lại một lần.")
                time.sleep(wait_seconds)
                continue
            raise OverpassRateLimitError(
                "Overpass tiếp tục trả 429 sau khi đã chờ. Dừng script; hãy đợi lâu hơn rồi chạy lại."
            )

        if response.status_code in (502, 503, 504):
            raise OverpassTransientError(
                f"Máy chủ Overpass trả HTTP {response.status_code}: {response.text[:300]}"
            )
        if response.status_code != 200:
            raise RuntimeError(
                f"Overpass trả HTTP {response.status_code}. Nội dung: {response.text[:1000]}"
            )
        try:
            payload = response.json()
        except ValueError as exc:
            raise OverpassTransientError(f"Overpass trả nội dung không phải JSON: {response.text[:300]}") from exc
        if payload.get("remark"):
            raise OverpassTransientError(f"Overpass remark: {payload['remark']}")
        time.sleep(max(0.0, pause))
        return payload
    raise OverpassRateLimitError("Không lấy được dữ liệu từ Overpass sau khi thử lại.")


def split_tile(tile: tuple[float, float, float, float]):
    south, west, north, east = tile
    mid_lat = (south + north) / 2
    mid_lon = (west + east) / 2
    return [
        (south, west, mid_lat, mid_lon),
        (south, mid_lon, mid_lat, east),
        (mid_lat, west, north, mid_lon),
        (mid_lat, mid_lon, north, east),
    ]


def cache_path(kind: str, tile: tuple[float, float, float, float]) -> Path:
    cache_dir = RAW_ROOT / "_overpass_cache"
    cache_dir.mkdir(parents=True, exist_ok=True)
    return cache_dir / f"{kind}_{tile_key(tile)}.json"


def fetch_tile(
    kind: str,
    tile: tuple[float, float, float, float],
    province_geom,
    session: requests.Session,
    endpoint: str,
    pause: float,
    refresh: bool,
    depth: int = 0,
    max_subdivide: int = 2,
) -> list[dict[str, Any]]:
    cache_file = cache_path(kind, tile)
    if cache_file.exists() and not refresh:
        payload = json.loads(cache_file.read_text(encoding="utf-8"))
        elements = payload.get("elements", [])
        log(f"  [CACHE] {kind}: {tile_label(tile)} -> {len(elements)} elements")
        return elements

    query = build_query(kind, tile)
    log(f"  [GET] {kind}: {tile_label(tile)} (lần chia {depth})")
    try:
        payload = request_overpass(session, query, endpoint, pause)
        cache_file.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        elements = payload.get("elements", [])
        log(f"  [OK]  {kind}: nhận {len(elements)} elements")
        return elements
    except OverpassRateLimitError:
        raise
    except OverpassTransientError as exc:
        if depth >= max_subdivide:
            raise RuntimeError(
                f"Không tải được ô {tile_label(tile)} của {kind} sau {max_subdivide} lần chia nhỏ: {exc}"
            ) from exc
        log(f"  [SPLIT] Ô quá nặng/lỗi tạm thời ({exc}); chia thành 4 ô nhỏ hơn.")
        time.sleep(10)
        all_elements: list[dict[str, Any]] = []
        for sub_tile in split_tile(tile):
            sub_geom = box(sub_tile[1], sub_tile[0], sub_tile[3], sub_tile[2])
            if sub_geom.intersects(province_geom):
                all_elements.extend(
                    fetch_tile(
                        kind, sub_tile, province_geom, session, endpoint, pause,
                        refresh, depth + 1, max_subdivide,
                    )
                )
        # Cache cả ô cha sau khi mọi ô con thành công để lần chạy sau tiếp tục
        # mà không phải gửi lại truy vấn lớn vốn đã bị ngắt.
        write_json_atomic(
            cache_file,
            {
                "elements": all_elements,
                "remark": "cached_from_successful_subtiles",
            },
        )
        return all_elements


def fetch_kind(
    kind: str,
    tiles: list[tuple[float, float, float, float]],
    province_geom,
    endpoint: str,
    pause: float,
    refresh: bool,
    max_subdivide: int,
) -> list[dict[str, Any]]:
    session = requests.Session()
    session.headers.update(
        {
            "User-Agent": "HungYen-MarketResearch-P2/1.0 (academic data collection; OpenStreetMap)",
            "Accept": "application/json",
        }
    )
    unique: dict[str, dict[str, Any]] = {}
    try:
        for index, tile in enumerate(tiles, start=1):
            log(f"[{kind.upper()} {index}/{len(tiles)}]")
            elements = fetch_tile(
                kind, tile, province_geom, session, endpoint, pause, refresh,
                depth=0, max_subdivide=max_subdivide,
            )
            for element in elements:
                element_type = element.get("type")
                element_id = element.get("id")
                if element_type and element_id is not None:
                    key = f"{element_type}/{element_id}"
                    # Nếu Overpass trả cùng một object nhiều lần, giữ bản có nhiều tags/geometry hơn.
                    old = unique.get(key)
                    if old is None or len(element.get("tags", {})) > len(old.get("tags", {})):
                        unique[key] = element
    finally:
        session.close()
    log(f"[{kind.upper()}] Tổng sau khử trùng lặp: {len(unique)} elements")
    return list(unique.values())


def extract_line_parts(geom) -> list[LineString]:
    if geom.is_empty:
        return []
    if geom.geom_type == "LineString":
        return [geom] if len(geom.coords) >= 2 and geom.length > 0 else []
    if geom.geom_type == "MultiLineString":
        return [part for part in geom.geoms if len(part.coords) >= 2 and part.length > 0]
    if isinstance(geom, GeometryCollection):
        parts: list[LineString] = []
        for child in geom.geoms:
            parts.extend(extract_line_parts(child))
        return parts
    return []


def overpass_way_to_linestring(element: dict[str, Any]):
    points = element.get("geometry") or []
    coords: list[tuple[float, float]] = []
    for item in points:
        lat, lon = item.get("lat"), item.get("lon")
        if isinstance(lat, (int, float)) and isinstance(lon, (int, float)):
            coords.append((float(lon), float(lat)))
    if len(coords) < 2:
        return None
    try:
        return LineString(coords)
    except Exception:  # noqa: BLE001
        return None


def roads_to_features(elements: list[dict[str, Any]], province_geom) -> list[dict[str, Any]]:
    features: list[dict[str, Any]] = []
    alley_highways = {"service", "living_street", "track", "alley", "footway"}
    for element in elements:
        if element.get("type") != "way":
            continue
        tags = element.get("tags") or {}
        highway = tags.get("highway")
        if not highway:
            continue
        line = overpass_way_to_linestring(element)
        if line is None or line.is_empty:
            continue
        if not line.is_valid:
            line = make_valid(line)
        try:
            clipped = line.intersection(province_geom)
        except Exception:  # noqa: BLE001
            continue
        parts = extract_line_parts(clipped)
        if not parts:
            continue
        if len(parts) == 1:
            output_geom = mapping(parts[0])
        else:
            output_geom = mapping(MultiLineString(parts))
        name = tags.get("name") or ""
        is_alley = highway in alley_highways or (highway == "residential" and not name.strip())
        features.append(
            {
                "type": "Feature",
                "properties": {
                    "osm_id": f"way/{element['id']}",
                    "name": name,
                    "highway": str(highway),
                    "surface": tags.get("surface"),
                    "is_alley": bool(is_alley),
                    "source": "OSM",
                },
                "geometry": output_geom,
            }
        )
    return features


def classify_poi(tags: dict[str, Any]) -> str:
    candidates: list[str] = []
    amenity = str(tags.get("amenity", ""))
    if amenity in EDUCATION_VALUES:
        candidates.append("education")
    if amenity in HEALTH_VALUES or tags.get("healthcare"):
        candidates.append("health")
    if amenity in FOOD_VALUES:
        candidates.append("food")
    if amenity in RETAIL_AMENITY_VALUES or tags.get("shop"):
        candidates.append("retail")
    if amenity in GOVERNMENT_VALUES or str(tags.get("office", "")) == "government":
        candidates.append("government")
    if amenity in TRANSPORT_VALUES:
        candidates.append("transport")
    if tags.get("tourism"):
        candidates.append("tourism")
    if candidates:
        return candidates[0]
    return "other"


def make_address(tags: dict[str, Any]) -> str | None:
    full = tags.get("addr:full")
    if full:
        return str(full)
    fields = (
        "addr:housenumber", "addr:street", "addr:place", "addr:suburb",
        "addr:city", "addr:province", "addr:postcode",
    )
    parts = [str(tags[key]).strip() for key in fields if tags.get(key)]
    return ", ".join(parts) if parts else None


def poi_point(element: dict[str, Any]):
    if element.get("type") == "node":
        lat, lon = element.get("lat"), element.get("lon")
    else:
        center = element.get("center") or {}
        lat, lon = center.get("lat"), center.get("lon")
    if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
        return None
    return Point(float(lon), float(lat))


def pois_to_features(elements: list[dict[str, Any]], province_geom) -> list[dict[str, Any]]:
    features: list[dict[str, Any]] = []
    for element in elements:
        tags = element.get("tags") or {}
        if not any(key in tags for key in POI_KEYS):
            continue
        point = poi_point(element)
        if point is None or not province_geom.covers(point):
            continue
        raw_type = next(
            (f"{key}={tags[key]}" for key in POI_KEYS if key in tags),
            "unknown",
        )
        element_type = element.get("type")
        element_id = element.get("id")
        if not element_type or element_id is None:
            continue
        features.append(
            {
                "type": "Feature",
                "properties": {
                    "osm_id": f"{element_type}/{element_id}",
                    "name": tags.get("name") or "",
                    "category": classify_poi(tags),
                    "raw_type": raw_type,
                    "address": make_address(tags),
                    "source": "OSM",
                },
                "geometry": mapping(point),
            }
        )
    return features


def write_json_atomic(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = path.with_suffix(path.suffix + ".tmp")
    temp_path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temp_path.replace(path)


def feature_collection(name: str, features: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "type": "FeatureCollection",
        "name": name,
        "features": features,
    }


def save_raw_snapshot(kind: str, elements: list[dict[str, Any]], tiles_count: int, endpoint: str, suffix: str = "") -> Path:
    path = RAW_ROOT / kind / f"osm_{kind}_raw{suffix}.json"
    metadata = {
        "retrieved_at_utc": datetime.now(timezone.utc).isoformat(),
        "source": "OpenStreetMap Overpass API",
        "endpoint": endpoint,
        "tiles_queried": tiles_count,
        "element_count": len(elements),
        "elements": elements,
    }
    write_json_atomic(path, metadata)
    return path


def write_query_log(kind: str, tiles: list[tuple[float, float, float, float]], suffix: str = "") -> None:
    path = RAW_ROOT / kind / f"overpass_queries{suffix}.txt"
    lines = [f"# Overpass QL queries for {kind}", f"# Created: {datetime.now(timezone.utc).isoformat()}", ""]
    for i, tile in enumerate(tiles, start=1):
        lines.append(f"## Tile {i}: {tile_label(tile)}")
        lines.append(build_query(kind, tile))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines), encoding="utf-8")


def run(args: argparse.Namespace) -> int:
    province_geom = load_province_geometry(args.province)
    tiles = make_tiles(province_geom, args.tile_size)
    if not tiles:
        raise RuntimeError("Không tạo được ô truy vấn nào từ province.geojson.")

    if args.dry_run:
        log(f"Ranh giới tỉnh: {args.province}")
        log(f"Bounding box: {province_geom.bounds}")
        log(f"Kích thước ô: {args.tile_size} độ")
        log(f"Số ô giao với polygon tỉnh: {len(tiles)}")
        for i, tile in enumerate(tiles, start=1):
            log(f"  {i:02d}. {tile_label(tile)}")
        log("DRY RUN: chưa gửi request và chưa tạo file dữ liệu.")
        return 0

    if args.smoke_test:
        smoke_tile = choose_smoke_tile(tiles, args.wards, province_geom)
        tiles = [smoke_tile]
        suffix = "_smoke_test"
        log(f"SMOKE TEST: chỉ truy vấn 1 ô gần Phường Phố Hiến: {tile_label(smoke_tile)}")
    else:
        suffix = ""
        existing = [PROCESSED_ROOT / "roads.geojson", PROCESSED_ROOT / "pois.geojson"]
        if not args.overwrite and any(path.exists() for path in existing):
            raise FileExistsError(
                "Đã có roads.geojson hoặc pois.geojson trong data/processed. "
                "Hãy backup trước; nếu thực sự muốn thay thế, chạy thêm --overwrite."
            )

    log(f"Endpoint: {args.endpoint}")
    log(f"Số ô sẽ truy vấn: {len(tiles)}; nghỉ giữa request: {args.pause}s")

    roads_raw = fetch_kind(
        "roads", tiles, province_geom, args.endpoint, args.pause, args.refresh, args.max_subdivide
    )
    pois_raw = fetch_kind(
        "pois", tiles, province_geom, args.endpoint, args.pause, args.refresh, args.max_subdivide
    )

    roads_features = roads_to_features(roads_raw, province_geom)
    pois_features = pois_to_features(pois_raw, province_geom)
    if not roads_features:
        raise RuntimeError("Không tạo được feature roads nào sau clip. Chưa ghi đè dữ liệu processed.")
    if not pois_features:
        raise RuntimeError("Không tạo được feature PoI nào sau lọc. Chưa ghi đè dữ liệu processed.")

    roads_fc = feature_collection("roads", roads_features)
    pois_fc = feature_collection("pois", pois_features)

    raw_suffix = suffix
    roads_raw_path = save_raw_snapshot("roads", roads_raw, len(tiles), args.endpoint, raw_suffix)
    pois_raw_path = save_raw_snapshot("pois", pois_raw, len(tiles), args.endpoint, raw_suffix)
    write_query_log("roads", tiles, suffix)
    write_query_log("pois", tiles, suffix)

    if args.smoke_test:
        roads_out = RAW_ROOT / "roads" / "roads_smoke_test.geojson"
        pois_out = RAW_ROOT / "pois" / "pois_smoke_test.geojson"
    else:
        roads_out = PROCESSED_ROOT / "roads.geojson"
        pois_out = PROCESSED_ROOT / "pois.geojson"

    write_json_atomic(roads_out, roads_fc)
    write_json_atomic(pois_out, pois_fc)

    log("\n=== KẾT QUẢ ===")
    log(f"roads: {len(roads_features)} features -> {roads_out.relative_to(REPO_ROOT)}")
    log(f"pois:  {len(pois_features)} features -> {pois_out.relative_to(REPO_ROOT)}")
    log(f"Raw roads: {roads_raw_path.relative_to(REPO_ROOT)}")
    log(f"Raw PoI:   {pois_raw_path.relative_to(REPO_ROOT)}")
    if args.smoke_test:
        log("Smoke test không ghi vào data/processed; hãy kiểm tra kết quả trước khi chạy toàn tỉnh.")
    else:
        log("Đã ghi 2 lớp processed. Tiếp theo chạy: python scripts/check_data.py --partial")
    return 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Tải roads và PoI từ OSM, cắt theo province.geojson của Hưng Yên."
    )
    parser.add_argument("--province", type=Path, default=DEFAULT_PROVINCE, help="Đường dẫn province.geojson")
    parser.add_argument("--wards", type=Path, default=DEFAULT_WARDS, help="Đường dẫn wards.geojson (để chọn ô smoke test)")
    parser.add_argument("--endpoint", default=DEFAULT_ENDPOINT, help="Overpass interpreter endpoint")
    parser.add_argument("--tile-size", type=float, default=DEFAULT_TILE_SIZE, help="Kích thước ô theo độ thập phân (mặc định 0.30)")
    parser.add_argument("--pause", type=float, default=DEFAULT_PAUSE, help="Số giây nghỉ giữa request thành công (mặc định 3)")
    parser.add_argument("--max-subdivide", type=int, default=2, help="Số lần chia nhỏ tối đa nếu Overpass timeout")
    parser.add_argument("--dry-run", action="store_true", help="Chỉ liệt kê ô truy vấn; không gọi API")
    parser.add_argument("--smoke-test", action="store_true", help="Chỉ tải 1 ô gần Phố Hiến; ghi file test trong data/raw")
    parser.add_argument("--refresh", action="store_true", help="Bỏ qua cache và tải lại dữ liệu từ Overpass")
    parser.add_argument("--overwrite", action="store_true", help="Cho phép ghi đè roads.geojson/pois.geojson trong processed")
    parser.add_argument("--version", action="version", version="fetch_osm.py 1.0")
    return parser.parse_args()


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    args = parse_args()
    try:
        return run(args)
    except KeyboardInterrupt:
        log("\nĐã dừng theo yêu cầu. Cache các ô tải thành công vẫn được giữ để lần sau tiếp tục.")
        return 130
    except Exception as exc:  # noqa: BLE001
        log(f"\n[LỖI] {exc}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
