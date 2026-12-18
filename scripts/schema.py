"""Định nghĩa chung cho 6 lớp dữ liệu của dự án.

File này là "hợp đồng dữ liệu" cho dự án bản đồ tỉnh Hưng Yên,
giữa P1/P2 (Minh Tuấn, Viết Cường – người tạo dữ liệu),
P3 (Phan Anh – backend) và P4/P5 (Minh Quân, Tuấn Anh – frontend). Không tự ý đổi tên file/trường
khi chưa thống nhất cả nhóm và cập nhật docs/03-du-lieu-va-schema.md.
"""

from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_DIR = REPO_ROOT / "data" / "processed"
SAMPLES_DIR = REPO_ROOT / "data" / "samples"

# Khung tọa độ rộng cho Việt Nam (gồm cả hải đảo) để bắt lỗi nhập nhầm lat/lng.
VIETNAM_BOUNDS = {
    "min_lng": 102.0,
    "max_lng": 118.0,
    "min_lat": 6.5,
    "max_lat": 24.0,
}

POI_CATEGORIES = [
    "education",
    "health",
    "food",
    "retail",
    "government",
    "transport",
    "tourism",
    "other",
]

GEOCODE_STATUSES = ["exact", "approximate", "manual", "failed"]

LAYER_SPECS = [
    {
        "id": "province",
        "name": "Ranh giới tỉnh",
        "file": "province.geojson",
        "map_layer_type": "fill",
        "geometry_types": ["Polygon", "MultiPolygon"],
        "required_fields": ["province_code", "name", "area_km2", "source"],
        "non_null_fields": ["province_code", "name", "source"],
        "unique_fields": ["province_code"],
        "non_negative_fields": ["area_km2"],
        "bool_fields": [],
        "year_fields": [],
        "enums": {},
        "min_features": 1,
    },
    {
        "id": "wards",
        "name": "Xã/Phường và dân số",
        "file": "wards.geojson",
        "map_layer_type": "fill",
        "geometry_types": ["Polygon", "MultiPolygon"],
        "required_fields": [
            "ward_code",
            "name",
            "province_code",
            "area_km2",
            "population",
            "population_year",
            "density",
            "source_population",
        ],
        "non_null_fields": ["ward_code", "name", "province_code"],
        "unique_fields": ["ward_code"],
        "non_negative_fields": ["area_km2", "population", "density"],
        "bool_fields": [],
        "year_fields": ["population_year"],
        "enums": {},
        "min_features": 1,
    },
    {
        "id": "roads",
        "name": "Đường phố, ngõ ngách",
        "file": "roads.geojson",
        "map_layer_type": "line",
        "geometry_types": ["LineString", "MultiLineString"],
        "required_fields": ["osm_id", "name", "highway", "surface", "is_alley", "source"],
        "non_null_fields": ["osm_id", "highway", "is_alley", "source"],
        "unique_fields": ["osm_id"],
        "non_negative_fields": [],
        "bool_fields": ["is_alley"],
        "year_fields": [],
        "enums": {},
        "min_features": 1,
    },
    {
        "id": "pois",
        "name": "Điểm PoI",
        "file": "pois.geojson",
        "map_layer_type": "circle",
        "geometry_types": ["Point"],
        "required_fields": ["osm_id", "name", "category", "raw_type", "address", "source"],
        "non_null_fields": ["osm_id", "category", "source"],
        "unique_fields": ["osm_id"],
        "non_negative_fields": [],
        "bool_fields": [],
        "year_fields": [],
        "enums": {"category": POI_CATEGORIES},
        "min_features": 1,
    },
    {
        "id": "companies",
        "name": "Doanh nghiệp",
        "file": "companies.geojson",
        "map_layer_type": "circle",
        "geometry_types": ["Point"],
        "required_fields": [
            "company_id",
            "name",
            "tax_code",
            "sector",
            "address",
            "ward_code",
            "geocode_status",
            "source",
        ],
        "non_null_fields": ["company_id", "name", "address", "geocode_status", "source"],
        "unique_fields": ["company_id"],
        "non_negative_fields": [],
        "bool_fields": [],
        "year_fields": [],
        "enums": {"geocode_status": GEOCODE_STATUSES},
        "min_features": 1,
    },
]