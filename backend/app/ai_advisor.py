"""Trợ lý AI gợi ý quyết định Market Research dựa trên dữ liệu thật tỉnh Hưng Yên.

- Sử dụng 100% thư viện chuẩn Python (không phụ thuộc requests/shapely/SDK AI).
- Chỉ nạp wards.geojson, companies.geojson, pois.geojson (bỏ qua roads.geojson 20 MB để phản hồi < 150ms).
- Hoạt động ngay ở chế độ local_grounded (không cần API key).
- Nếu có biến môi trường GEMINI_API_KEY, tự nâng cấp lời giải thích qua Gemini REST API dựa trên
  chính số liệu đã tính (nếu lỗi/timeout sẽ tự fallback về local_grounded).
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any

MACRO_2026 = {
    "total_enterprises": 17650,
    "total_workers": 519396,
    "households_and_units": 197064,
    "source": "Tổng điều tra kinh tế 2026 – Cổng TTĐT tỉnh Hưng Yên",
}

POI_LABELS_VI = {
    "education": "Giáo dục",
    "health": "Y tế",
    "food": "Ăn uống",
    "retail": "Bán lẻ",
    "government": "Cơ quan hành chính",
    "transport": "Giao thông",
    "tourism": "Du lịch",
    "other": "Khác",
}

SIZE_TIER_LABELS_VI = {
    "1_large_fdi_or_major_plant": "Lớn / FDI & Nhà máy trọng điểm",
    "2_medium_industrial_park": "Vừa / Doanh nghiệp trong KCN",
    "3_sme_outside_ip": "Vừa & nhỏ (SME) ngoài KCN",
    "unclassified": "Chưa công khai quy mô",
}

POST_MERGER_NOTE = (
    "Tỉnh Hưng Yên mới (sau sáp nhập tỉnh Thái Bình từ 01/7/2025 theo NQ 202/2025/QH15 & "
    "NQ 1666/NQ-UBTVQH15) gồm 104 xã/phường, bao gồm cả các phường/xã thuộc Thái Bình cũ "
    "như Phường Trần Lãm, Phường Thái Bình, Phường Trà Lý, Xã Đông Hưng... "
    "Mọi xã/phường trong JSON DỮ LIỆU đều thuộc tỉnh Hưng Yên."
)

EARTH_RADIUS_KM = 6371.0088

SECTOR_KEYWORDS: list[tuple[str, tuple[str, ...]]] = [
    ("Sản xuất", ("san xuat", "nha xuong", "nha may", "che tao", "co khi", "may mac", "det may", "dien tu", "kcn", "cong nghiep")),
    ("Logistics", ("logistics", "kho bai", "kho van", "giao nhan", "chuoi cung ung")),
    ("Vận tải", ("van tai", "van chuyen", "xe tai", "ben xe")),
    ("Công nghệ & CNTT", ("cong nghe", "phan mem", "cntt", "tech", "it ", "vien thong")),
    ("Thương mại", ("thuong mai", "ban le", "cua hang", "sieu thi", "phan phoi", "ban buon", "tap hoa", "f&b", "nha hang", "cafe", "an uong")),
    ("Xây dựng", ("xay dung", "thi cong", "vat lieu", "vlxd", "ha tang")),
    ("Bất động sản", ("bat dong san", "bds", "chung cu", "khu do thi", "cho thue", "nha o")),
    ("Giáo dục & Y tế", ("y te", "phong kham", "benh vien", "nha thuoc", "truong", "giao duc", "dao tao", "trung tam ngoai ngu")),
    ("Nông nghiệp", ("nong nghiep", "nong san", "chan nuoi", "thuy san", "che bien nong")),
    ("Năng lượng", ("nang luong", "dien mat troi", "solar", "tram sac")),
    ("Môi trường", ("moi truong", "nuoc sach", "xu ly rac", "tai che")),
    ("Dịch vụ", ("dich vu", "khach san", "du lich", "spa", "tham my", "tai chinh", "ngan hang", "ke toan", "tu van")),
]

INDUSTRIAL_SECTORS = {"Sản xuất", "Logistics", "Vận tải"}
RETAIL_SECTORS = {"Thương mại", "Dịch vụ"}
SERVICE_SECTORS = {"Dịch vụ", "Bất động sản", "Giáo dục & Y tế", "Công nghệ & CNTT"}


def normalize_vi(value: Any) -> str:
    if value is None:
        return ""
    s = unicodedata.normalize("NFD", str(value))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("đ", "d").replace("Đ", "d")
    return re.sub(r"\s+", " ", s.lower()).strip()


def haversine_km(lon1: float, lat1: float, lon2: float, lat2: float) -> float:
    r = math.radians
    dlat = r(lat2 - lat1)
    dlon = r(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(r(lat1)) * math.cos(r(lat2)) * math.sin(dlon / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(min(1.0, math.sqrt(a)))


def feature_center(geom: dict[str, Any] | None) -> tuple[float, float] | None:
    if not geom or not geom.get("coordinates"):
        return None
    if geom.get("type") == "Point":
        c = geom["coordinates"]
        return (float(c[0]), float(c[1])) if len(c) >= 2 else None
    minx = miny = float("inf")
    maxx = maxy = float("-inf")

    def walk(node: Any) -> None:
        nonlocal minx, miny, maxx, maxy
        if not isinstance(node, list) or not node:
            return
        if isinstance(node[0], (int, float)) and isinstance(node[1], (int, float)):
            x, y = float(node[0]), float(node[1])
            if x < minx:
                minx = x
            if x > maxx:
                maxx = x
            if y < miny:
                miny = y
            if y > maxy:
                maxy = y
            return
        for ch in node:
            walk(ch)

    walk(geom["coordinates"])
    if not math.isfinite(minx):
        return None
    return ((minx + maxx) / 2.0, (miny + maxy) / 2.0)


def _min_max(values: list[float]):
    if not values:
        return lambda _: 0.0
    lo, hi = min(values), max(values)
    if hi <= lo:
        return lambda _: 0.0
    span = hi - lo
    return lambda v: (v - lo) / span


def _fmt_int(val: int | float) -> str:
    return f"{int(round(val)):,}".replace(",", ".")


class MarketAdvisor:
    """Bộ phân tích & cố vấn quyết định dựa trên dữ liệu địa lý thật của tỉnh Hưng Yên."""

    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir
        self._mtimes: dict[str, float] = {}
        self.wards: list[dict[str, Any]] = []
        self.ward_by_code: dict[str, dict[str, Any]] = {}
        self.sample_companies = 0
        self.sample_pois = 0
        self.multi_sector_count = 0
        self.total_schools = 0
        self.total_higher_ed = 0
        self.total_population = 0
        self.total_area_km2 = 0.0
        self.sector_counts: Counter[str] = Counter()
        self.primary_sector_counts: Counter[str] = Counter()
        self.size_tier_counts: Counter[str] = Counter()
        self.public_scale_companies: list[dict[str, Any]] = []
        self.poi_category_counts: Counter[str] = Counter()
        self._ensure_loaded()

    def _file_sig(self) -> dict[str, float]:
        sig: dict[str, float] = {}
        for name in ("wards.geojson", "companies.geojson", "pois.geojson"):
            p = self.data_dir / name
            sig[name] = p.stat().st_mtime if p.exists() else 0.0
        return sig

    def _ensure_loaded(self) -> None:
        sig = self._file_sig()
        if self.wards and sig == self._mtimes:
            return
        self._mtimes = sig
        self.wards = []
        self.ward_by_code = {}
        self.sample_companies = 0
        self.sample_pois = 0
        self.multi_sector_count = 0
        self.total_schools = 0
        self.total_higher_ed = 0
        self.total_population = 0
        self.total_area_km2 = 0.0
        self.sector_counts = Counter()
        self.primary_sector_counts = Counter()
        self.size_tier_counts = Counter()
        self.public_scale_companies = []
        self.poi_category_counts = Counter()

        wards_path = self.data_dir / "wards.geojson"
        if not wards_path.exists():
            return
        wards_fc = json.loads(wards_path.read_text(encoding="utf-8-sig"))
        for f in wards_fc.get("features", []):
            p = f.get("properties") or {}
            code = str(p.get("ward_code") or "").strip()
            if not code:
                continue
            name = str(p.get("name") or code).strip()
            short_name = re.sub(r"^(Phường|Xã)\s+", "", name, flags=re.I).strip()
            w = {
                "ward_code": code,
                "name": name,
                "norm_name": normalize_vi(name),
                "norm_short": normalize_vi(short_name),
                "population": float(p["population"]) if isinstance(p.get("population"), (int, float)) else 0.0,
                "density": float(p["density"]) if isinstance(p.get("density"), (int, float)) else 0.0,
                "area_km2": float(p["area_km2"]) if isinstance(p.get("area_km2"), (int, float)) else 0.0,
                "center": feature_center(f.get("geometry")),
                "companyCount": 0,
                "sectors": Counter(),
                "poiCount": 0,
                "categories": Counter(),
                "schoolCount": 0,
                "higherEdCount": 0,
                "highSchoolCount": 0,
            }
            self.wards.append(w)
            self.ward_by_code[code] = w
            self.total_population += int(round(w["population"]))
            self.total_area_km2 += w["area_km2"]

        comp_path = self.data_dir / "companies.geojson"
        if comp_path.exists():
            comp_fc = json.loads(comp_path.read_text(encoding="utf-8-sig"))
            for f in comp_fc.get("features", []):
                p = f.get("properties") or {}
                self.sample_companies += 1
                code = str(p.get("ward_code") or "").strip()
                raw_sectors = p.get("sectors")
                if isinstance(raw_sectors, list) and raw_sectors:
                    secs = list(dict.fromkeys(str(s).strip() for s in raw_sectors if str(s).strip()))
                else:
                    s0 = str(p.get("sector") or "Chưa xác định").strip() or "Chưa xác định"
                    secs = [s0]
                if len(secs) > 1:
                    self.multi_sector_count += 1
                self.primary_sector_counts[secs[0]] += 1
                size_key = str(p.get("size_tier") or "unclassified").strip() or "unclassified"
                self.size_tier_counts[size_key] += 1
                if p.get("public_employees") or p.get("public_revenue_or_capital"):
                    self.public_scale_companies.append(
                        {
                            "name": str(p.get("name") or "").strip(),
                            "ward_name": str(p.get("ward_name") or "").strip(),
                            "public_employees": str(p.get("public_employees") or "").strip(),
                            "public_revenue_or_capital": str(p.get("public_revenue_or_capital") or "").strip(),
                            "source": str(p.get("public_scale_source") or "").strip(),
                        }
                    )
                for s in secs:
                    self.sector_counts[s] += 1
                w = self.ward_by_code.get(code)
                if w:
                    w["companyCount"] += 1
                    for s in secs:
                        w["sectors"][s] += 1

        poi_path = self.data_dir / "pois.geojson"
        if poi_path.exists():
            poi_fc = json.loads(poi_path.read_text(encoding="utf-8-sig"))
            for f in poi_fc.get("features", []):
                p = f.get("properties") or {}
                self.sample_pois += 1
                cat = str(p.get("category") or "other").strip() or "other"
                self.poi_category_counts[cat] += 1
                edu_level = str(p.get("edu_level") or "").strip()
                if cat == "education":
                    self.total_schools += 1
                    if edu_level == "higher_ed":
                        self.total_higher_ed += 1
                code = str(p.get("ward_code") or "").strip()
                w = self.ward_by_code.get(code)
                if w:
                    w["poiCount"] += 1
                    w["categories"][cat] += 1
                    if cat == "education":
                        w["schoolCount"] += 1
                        if edu_level == "higher_ed":
                            w["higherEdCount"] += 1
                        elif edu_level == "high_school":
                            w["highSchoolCount"] += 1

    def _detect_intent(self, question: str, context: dict[str, Any]) -> tuple[str, str | None, bool, list[str]]:
        norm = f" {normalize_vi(question)} "
        talent_focus = any(
            kw in norm
            for kw in ("nhan luc", "lao dong", "truong", "dai hoc", "cao dang", "sinh vien", "ky su", "hoc sinh", "dao tao", "day nghe")
        )
        target_sector: str | None = None
        for sec, kws in SECTOR_KEYWORDS:
            if any(kw in norm for kw in kws):
                target_sector = sec
                break

        preset = str(context.get("preset") or "").strip()
        if target_sector in INDUSTRIAL_SECTORS or any(k in norm for k in ("nha xuong", "nha may", "kcn", "san xuat", "logistics", "kho bai", "van tai")):
            preset = "industrial"
        elif target_sector in ("Giáo dục & Y tế", "Công nghệ & CNTT") or any(k in norm for k in ("y te", "phong kham", "benh vien", "truong", "giao duc", "dich vu", "dao tao", "cntt")):
            preset = "service"
        elif target_sector == "Thương mại" or any(k in norm for k in ("ban le", "mo quan", "cua hang", "sieu thi", "f&b", "cafe", "tra sua", "nha hang")):
            preset = "retail"
        if preset not in ("retail", "industrial", "service"):
            preset = "retail"

        mentioned_codes: list[str] = []
        for w in self.wards:
            if w["norm_name"] and w["norm_name"] in norm:
                mentioned_codes.append(w["ward_code"])
            elif len(w["norm_short"]) >= 5 and f" {w['norm_short']} " in norm:
                mentioned_codes.append(w["ward_code"])
        mentioned_codes = list(dict.fromkeys(mentioned_codes))
        return preset, target_sector, talent_focus, mentioned_codes

    def _score_wards(
        self, preset: str, target_sector: str | None, talent_focus: bool
    ) -> list[dict[str, Any]]:
        if not self.wards:
            return []
        norm_pop = _min_max([w["population"] for w in self.wards])
        norm_dens = _min_max([w["density"] for w in self.wards])
        norm_area = _min_max([w["area_km2"] for w in self.wards])
        talent_vals = [w["higherEdCount"] * 8.0 + w["highSchoolCount"] * 3.0 + w["schoolCount"] * 0.5 for w in self.wards]
        norm_talent = _min_max(talent_vals)

        retail_poi_vals = [w["categories"]["retail"] + w["categories"]["food"] + w["categories"]["transport"] for w in self.wards]
        norm_retail_poi = _min_max(retail_poi_vals)
        retail_comp_vals = [sum(w["sectors"][s] for s in RETAIL_SECTORS) for w in self.wards]
        norm_retail_comp = _min_max(retail_comp_vals)

        ind_comp_vals = [sum(w["sectors"][s] for s in INDUSTRIAL_SECTORS) for w in self.wards]
        norm_ind_comp = _min_max(ind_comp_vals)
        ind_poi_vals = [w["categories"]["transport"] + w["categories"]["other"] for w in self.wards]
        norm_ind_poi = _min_max(ind_poi_vals)

        svc_gap_vals = [
            ((w["categories"]["health"] + w["categories"]["education"]) / w["population"] * 10000.0)
            if w["population"] > 0 else 0.0
            for w in self.wards
        ]
        norm_svc_per_10k = _min_max(svc_gap_vals)
        svc_comp_vals = [sum(w["sectors"][s] for s in SERVICE_SECTORS) for w in self.wards]
        norm_svc_comp = _min_max(svc_comp_vals)

        rows: list[dict[str, Any]] = []
        for i, w in enumerate(self.wards):
            same_sec = w["sectors"].get(target_sector, 0) if target_sector else 0
            if preset == "industrial":
                raw = (
                    0.15 * norm_pop(w["population"])
                    + 0.25 * norm_ind_comp(ind_comp_vals[i])
                    + 0.20 * norm_area(w["area_km2"])
                    + 0.20 * norm_ind_poi(ind_poi_vals[i])
                    + 0.20 * norm_talent(talent_vals[i])
                )
            elif preset == "service":
                raw = (
                    0.30 * norm_pop(w["population"])
                    + 0.20 * norm_dens(w["density"])
                    + 0.25 * (0.5 * (1.0 - norm_svc_per_10k(svc_gap_vals[i])) + 0.5 * norm_talent(talent_vals[i]))
                    + 0.25 * norm_svc_comp(svc_comp_vals[i])
                )
            else:
                raw = (
                    0.30 * norm_pop(w["population"])
                    + 0.25 * norm_dens(w["density"])
                    + 0.20 * norm_retail_poi(retail_poi_vals[i])
                    + 0.15 * (1.0 - norm_retail_comp(retail_comp_vals[i]))
                    + 0.10 * norm_talent(talent_vals[i])
                )
            if talent_focus:
                raw = 0.72 * raw + 0.28 * norm_talent(talent_vals[i])
            score = int(round(max(0.0, min(100.0, raw * 100.0))))
            rows.append(
                {
                    "ward_code": w["ward_code"],
                    "name": w["name"],
                    "score": score,
                    "population": int(round(w["population"])),
                    "density": round(w["density"], 1),
                    "area_km2": round(w["area_km2"], 1),
                    "companyCount": w["companyCount"],
                    "sameSectorCount": same_sec,
                    "poiCount": w["poiCount"],
                    "schoolCount": w["schoolCount"],
                    "higherEdCount": w["higherEdCount"],
                    "highSchoolCount": w["highSchoolCount"],
                    "center": w["center"],
                    "topSectors": [k for k, _ in w["sectors"].most_common(3)],
                }
            )
        rows.sort(key=lambda r: (-r["score"], -r["population"]))
        return rows

    def _build_reason(self, row: dict[str, Any], preset: str, target_sector: str | None) -> str:
        parts = [f"{_fmt_int(row['population'])} dân"]
        if target_sector and row["sameSectorCount"] > 0:
            parts.append(f"{row['sameSectorCount']} DN {target_sector}")
        else:
            parts.append(f"{row['companyCount']} DN")
        if row["higherEdCount"] > 0:
            parts.append(f"{row['higherEdCount']} ĐH/CĐ & {row['schoolCount']} trường")
        elif row["schoolCount"] > 0:
            parts.append(f"{row['schoolCount']} trường")
        if preset == "retail":
            parts.append(f"{row['poiCount']} PoI")
        return " · ".join(parts)

    def _try_gemini_enrich(self, question: str, payload: dict[str, Any]) -> dict[str, Any] | None:
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not api_key:
            return None
        model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        grounded = {
            "question": question,
            "preset": payload["preset"],
            "targetSector": payload["targetSector"],
            "topRecommendations": [
                {
                    "name": r["name"],
                    "score": r["score"],
                    "population": r["population"],
                    "companyCount": r["companyCount"],
                    "sameSectorCount": r["sameSectorCount"],
                    "schoolCount": r["schoolCount"],
                    "higherEdCount": r["higherEdCount"],
                    "poiCount": r["poiCount"],
                }
                for r in payload["recommendations"]
            ],
            "macro2026": MACRO_2026,
            "sampleStats": payload["meta"],
        }
        prompt = (
            "Bạn là chuyên gia phân tích thị trường tỉnh Hưng Yên. Chỉ dùng đúng số liệu JSON sau, "
            "không bịa thêm số liệu. Trả về DUY NHẤT JSON hợp lệ có 3 khóa: "
            '{"summary": "tối đa 2 câu tiếng Việt súc tích", "insights": ["2-3 ý ngắn"], "risks": ["1-2 lưu ý ngắn"]}.\n'
            f"DỮ LIỆU: {json.dumps(grounded, ensure_ascii=False)}"
        )
        body = json.dumps(
            {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            if isinstance(parsed, dict) and isinstance(parsed.get("summary"), str):
                return parsed
        except (urllib.error.URLError, KeyError, IndexError, ValueError, TimeoutError, OSError):
            return None
        return None

    def advise(self, question: str, context: dict[str, Any] | None = None) -> dict[str, Any]:
        self._ensure_loaded()
        ctx = context or {}
        preset, target_sector, talent_focus, mentioned_codes = self._detect_intent(question, ctx)
        ranked = self._score_wards(preset, target_sector, talent_focus)
        by_code = {r["ward_code"]: r for r in ranked}

        focus_codes: list[str] = list(mentioned_codes)
        if not focus_codes and isinstance(ctx.get("compareWardCodes"), list):
            focus_codes = [str(c) for c in ctx["compareWardCodes"] if str(c) in by_code]
        if not focus_codes and ctx.get("selectedWardCode") in by_code and any(
            k in normalize_vi(question) for k in ("khu vuc nay", "vung chon", "xa nay", "phuong nay", "tai day", "o day")
        ):
            focus_codes = [str(ctx["selectedWardCode"])]

        radius_info = ctx.get("radius")
        if (
            not focus_codes
            and isinstance(radius_info, dict)
            and isinstance(radius_info.get("lng"), (int, float))
            and isinstance(radius_info.get("lat"), (int, float))
            and any(k in normalize_vi(question) for k in ("vung chon", "ban kinh", "khu vuc nay", "o day", "xung quanh"))
        ):
            rlng, rlat = float(radius_info["lng"]), float(radius_info["lat"])
            rkm = float(radius_info.get("radiusKm") or 3.0)
            inside = [
                r for r in ranked
                if r["center"] and haversine_km(rlng, rlat, r["center"][0], r["center"][1]) <= max(rkm, 4.0)
            ]
            if inside:
                focus_codes = [r["ward_code"] for r in inside[:3]]

        chosen = [by_code[c] for c in focus_codes if c in by_code][:3] if focus_codes else ranked[:3]
        recs = [
            {
                "ward_code": r["ward_code"],
                "name": r["name"],
                "score": r["score"],
                "population": r["population"],
                "companyCount": r["companyCount"],
                "sameSectorCount": r["sameSectorCount"],
                "poiCount": r["poiCount"],
                "schoolCount": r["schoolCount"],
                "higherEdCount": r["higherEdCount"],
                "reason": self._build_reason(r, preset, target_sector),
            }
            for r in chosen
        ]

        preset_label = {"retail": "Bán lẻ & F&B", "industrial": "Sản xuất & KCN", "service": "Dịch vụ & YT/GD"}[preset]
        if recs:
            top_names = ", ".join(r["name"] for r in recs)
            summary = (
                f"Kịch bản {preset_label}"
                + (f" ({target_sector})" if target_sector else "")
                + f": ưu tiên {top_names} dựa trên dân số, mật độ doanh nghiệp đa ngành và nguồn nhân lực trường học."
            )
        else:
            summary = "Chưa đủ dữ liệu xã/phường để đề xuất."

        insights: list[str] = []
        if recs:
            best = recs[0]
            insights.append(
                f"{best['name']} dẫn đầu ({best['score']}/100): {_fmt_int(best['population'])} dân, "
                f"{best['companyCount']} DN mẫu, {best['schoolCount']} trường ({best['higherEdCount']} ĐH/CĐ)."
            )
            total_rec_schools = sum(r["schoolCount"] for r in recs)
            total_rec_he = sum(r["higherEdCount"] for r in recs)
            insights.append(
                f"Nhóm đề xuất tập trung {total_rec_schools} cơ sở giáo dục ({total_rec_he} ĐH/CĐ/nghề) hỗ trợ tuyển dụng."
            )
        insights.append(
            f"Mẫu web gồm {_fmt_int(self.sample_companies)} DN ({self.multi_sector_count} đa lĩnh vực) trên {_fmt_int(len(self.wards))} xã; "
            f"tham chiếu vĩ mô 2026: {_fmt_int(MACRO_2026['total_enterprises'])} DN, {_fmt_int(MACRO_2026['total_workers'])} lao động."
        )

        risks = [
            "Tọa độ DN mở rộng là mức xấp xỉ nội vùng xã/phường — cần khảo sát thực địa trước khi thuê mặt bằng.",
            f"Dữ liệu web là mẫu đại diện ({_fmt_int(self.sample_companies)}/{_fmt_int(MACRO_2026['total_enterprises'])} DN toàn tỉnh theo TĐTKT 2026).",
        ]

        actions: list[dict[str, Any]] = [
            {"type": "color_opportunity", "label": "Tô điểm cơ hội", "preset": preset},
        ]
        if len(recs) >= 2:
            actions.append(
                {
                    "type": "compare_wards",
                    "label": f"So sánh Top {len(recs)}",
                    "ward_codes": [r["ward_code"] for r in recs],
                }
            )
        if target_sector:
            actions.append({"type": "filter_sector", "label": f"Lọc DN {target_sector}", "sector": target_sector})
        elif recs:
            actions.append({"type": "fly_ward", "label": f"Xem {recs[0]['name']}", "ward_code": recs[0]["ward_code"]})

        result: dict[str, Any] = {
            "mode": "local_grounded",
            "preset": preset,
            "targetSector": target_sector,
            "summary": summary,
            "recommendations": recs,
            "insights": insights,
            "risks": risks,
            "actions": actions,
            "meta": {
                "sampleCompanies": self.sample_companies,
                "multiSectorCompanies": self.multi_sector_count,
                "samplePois": self.sample_pois,
                "totalSchools": self.total_schools,
                "totalHigherEd": self.total_higher_ed,
                "macroTotalEnterprises": MACRO_2026["total_enterprises"],
                "macroTotalWorkers": MACRO_2026["total_workers"],
            },
        }

        gemini = self._try_gemini_enrich(question, result)
        if gemini:
            result["mode"] = "gemini_grounded"
            result["summary"] = gemini["summary"].strip()
            if isinstance(gemini.get("insights"), list) and gemini["insights"]:
                result["insights"] = [str(x) for x in gemini["insights"][:3]]
            if isinstance(gemini.get("risks"), list) and gemini["risks"]:
                result["risks"] = [str(x) for x in gemini["risks"][:2]]

        return result

    def _active_model_label(self) -> tuple[str, str]:
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if api_key:
            model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
            return ("gemini_grounded", f"Gemini ({model})")
        return ("local_grounded", "Rule-based Market Engine (local_grounded)")

    def _try_gemini_json(self, prompt: str, timeout: int = 12) -> dict[str, Any] | None:
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not api_key:
            return None
        model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        body = json.dumps(
            {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.25, "responseMimeType": "application/json"},
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        for attempt in range(2):
            try:
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(text)
                return parsed if isinstance(parsed, dict) else None
            except urllib.error.HTTPError as exc:
                print(f"[AI] Gemini HTTP {exc.code} (model={model}, attempt={attempt + 1})", file=sys.stderr, flush=True)
                if exc.code in (429, 503) and attempt == 0:
                    time.sleep(0.8)
                    continue
                return None
            except (urllib.error.URLError, KeyError, IndexError, ValueError, TimeoutError, OSError) as exc:
                print(f"[AI] Gemini error {type(exc).__name__} (model={model}, attempt={attempt + 1})", file=sys.stderr, flush=True)
                return None
        return None

    _OFFTOPIC_RE = re.compile(
        r"\b(?:"
        r"hoang sa|truong sa|nau pho|nau an|cong thuc nau|bong da|world cup|"
        r"thoi tiet|xo so|bitcoin|crypto|code python|viet code|giai toan|"
        r"tu vi|boi toan|ca si|phim|game"
        r")\b"
    )

    _DOMAIN_RE = re.compile(
        r"\b(?:"
        r"hung yen|thai binh|phuong|dvhc|xa nao|phuong nao|dia ban nao|"
        r"dan so|dong dan|nhieu dan|it dan|mat do|dien tich|rong nhat|"
        r"doanh nghiep|cong ty|cty|dn|mst|nganh|linh vuc|"
        r"san xuat|thuong mai|ban le|f&b|cafe|ca phe|tra sua|nha hang|tiem banh|"
        r"dich vu|xay dung|bat dong san|bds|logistics|kho bai|van tai|"
        r"cong nghe|cntt|nong nghiep|nang luong|moi truong|"
        r"y te|phong kham|benh vien|nha thuoc|ngan hang|sieu thi|khach san|du lich|"
        r"giao duc|truong|dai hoc|cao dang|hoc vien|dh/cd|dh|cd|day nghe|"
        r"sinh vien|nhan luc|lao dong|tuyen dung|thpt|thcs|tieu hoc|mam non|"
        r"quy mo|doanh thu|nhan su|fdi|von dieu le|"
        r"poi|tien ich|ban kinh|so sanh|xep hang|co hoi|chien luoc|"
        r"mo cua hang|mo quan|nha xuong|nha may|kcn|khu cong nghiep|"
        r"mat bang|thi truong|kinh doanh|dau tu|canh tranh|"
        r"ban do|wemap|thong ke|vung chon|nen mo|lap cong ty|khoi nghiep|"
        r"xin chao|hello"
        r")\b"
    )

    _FOLLOWUP_RE = re.compile(
        r"\b(?:con xa nao|chi tiet hon|tai sao|vi sao|rui ro|phan tich them|nhieu nhat|it nhat|cu the hon)\b"
    )

    _EDU_INTENT_RE = re.compile(
        r"\b(?:dai hoc|cao dang|dh/cd|dh|cd|hoc vien|nhieu truong|truong dh|truong cd|nguon nhan luc|nhan luc tot|dao tao|day nghe)\b"
    )

    _SECTOR_OVERVIEW_RE = re.compile(
        r"\b(?:linh vuc nao|nganh nao|nganh nghe nao|co cau nganh|phan bo nganh|thong ke nganh|"
        r"nhieu doanh nghiep hoat dong|tap trung o linh vuc|tap trung o nganh|top nganh|top linh vuc)\b"
    )

    _POI_OVERVIEW_RE = re.compile(
        r"\b(?:loai poi nao|nhom poi nao|tien ich nao nhieu|phan bo poi|co cau poi|nhieu tien ich loai nao|thong ke poi)\b"
    )

    _SCALE_INTENT_RE = re.compile(
        r"\b(?:quy mo|nhan su|doanh thu|von dieu le|bao nhieu lao dong|so luong lao dong|doanh nghiep lon|fdi)\b"
    )

    def _sorted_sector_breakdown(self) -> list[dict[str, Any]]:
        items = [
            {
                "sector": sec,
                "multiSectorCount": cnt,
                "primaryCount": self.primary_sector_counts.get(sec, 0),
            }
            for sec, cnt in self.sector_counts.items()
        ]
        items.sort(key=lambda x: (x["sector"] == "Chưa xác định", -x["multiSectorCount"], -x["primaryCount"], x["sector"]))
        return items

    def _province_stats_snapshot(self) -> dict[str, Any]:
        sectors = self._sorted_sector_breakdown()
        pois = [
            {"category": c, "label": POI_LABELS_VI.get(c, c), "count": n}
            for c, n in self.poi_category_counts.most_common()
        ]
        top_pop = [
            {"name": w["name"], "ward_code": w["ward_code"], "population": int(round(w["population"])), "density": round(w["density"], 1)}
            for w in sorted(self.wards, key=lambda x: -x["population"])[:5]
        ]
        top_dens = [
            {"name": w["name"], "ward_code": w["ward_code"], "density": round(w["density"], 1), "population": int(round(w["population"]))}
            for w in sorted(self.wards, key=lambda x: -x["density"])[:5]
        ]
        top_comp = [
            {
                "name": w["name"],
                "ward_code": w["ward_code"],
                "companyCount": w["companyCount"],
                "topSectors": [k for k, _ in w["sectors"].most_common(3)],
            }
            for w in sorted(self.wards, key=lambda x: (-x["companyCount"], -x["population"]))[:5]
        ]
        top_poi = [
            {"name": w["name"], "ward_code": w["ward_code"], "poiCount": w["poiCount"]}
            for w in sorted(self.wards, key=lambda x: (-x["poiCount"], -x["population"]))[:5]
        ]
        top_edu = [
            {"name": w["name"], "ward_code": w["ward_code"], "higherEdCount": w["higherEdCount"], "schoolCount": w["schoolCount"]}
            for w in sorted(self.wards, key=lambda x: (-x["higherEdCount"], -x["schoolCount"], -x["population"]))[:5]
        ]
        tier_order = ("1_large_fdi_or_major_plant", "2_medium_industrial_park", "3_sme_outside_ip", "unclassified")
        size_tiers = [
            {"tier": k, "label": SIZE_TIER_LABELS_VI[k], "count": self.size_tier_counts.get(k, 0)}
            for k in tier_order
        ]
        avg_workers = round(MACRO_2026["total_workers"] / MACRO_2026["total_enterprises"], 1)
        return {
            "totalWards": len(self.wards),
            "totalPopulation": self.total_population,
            "totalAreaKm2": round(self.total_area_km2, 2),
            "sampleCompanies": self.sample_companies,
            "multiSectorCompanies": self.multi_sector_count,
            "samplePois": self.sample_pois,
            "totalSchools": self.total_schools,
            "totalHigherEd": self.total_higher_ed,
            "sectorBreakdown": sectors,
            "sizeTierBreakdown": size_tiers,
            "publicScaleCount": len(self.public_scale_companies),
            "publicScaleHighlights": self.public_scale_companies[:10],
            "macroAvgWorkersPerEnterprise": avg_workers,
            "companyScaleNote": (
                "CSDL công khai tại Việt Nam không công bố doanh thu và nhân sự từng DN tư nhân; "
                f"hệ thống đã phân tầng quy mô cho các DN cốt lõi và bình quân lao động toàn tỉnh là {avg_workers} lao động/DN theo TĐTKT 2026."
            ),
            "poiBreakdown": pois,
            "topByPopulation": top_pop,
            "topByDensity": top_dens,
            "topByCompanies": top_comp,
            "topByPois": top_poi,
            "topByHigherEd": top_edu,
        }

    def _is_in_domain(
        self,
        message: str,
        mentioned_codes: list[str],
        has_valid_history: bool = False,
    ) -> bool:
        norm = normalize_vi(message)
        if self._OFFTOPIC_RE.search(norm):
            return False
        if mentioned_codes:
            return True
        if self._DOMAIN_RE.search(norm):
            return True
        if has_valid_history and self._FOLLOWUP_RE.search(norm):
            return True
        return False

    def strategy(
        self,
        preset: str = "retail",
        target_sector: str | None = None,
        talent_focus: bool = False,
        context: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        self._ensure_loaded()
        p = preset if preset in ("retail", "industrial", "service") else "retail"
        sec = (target_sector or "").strip() or None
        if sec == "Tất cả ngành":
            sec = None
        ranked = self._score_wards(p, sec, bool(talent_focus))
        top3 = ranked[:3]
        preset_label = {"retail": "Bán lẻ & F&B", "industrial": "Sản xuất & KCN", "service": "Dịch vụ & YT/GD"}[p]
        headline = f"Chiến lược mở rộng {preset_label}" + (f" · ngành {sec}" if sec else "") + " tại Hưng Yên"

        recs = [
            {
                "ward_code": r["ward_code"],
                "name": r["name"],
                "score": r["score"],
                "population": r["population"],
                "companyCount": r["companyCount"],
                "sameSectorCount": r["sameSectorCount"],
                "poiCount": r["poiCount"],
                "schoolCount": r["schoolCount"],
                "higherEdCount": r["higherEdCount"],
                "reason": self._build_reason(r, p, sec),
            }
            for r in top3
        ]

        total_pop = sum(r["population"] for r in recs)
        total_schools = sum(r["schoolCount"] for r in recs)
        total_he = sum(r["higherEdCount"] for r in recs)
        total_comps = sum(r["companyCount"] for r in recs)
        total_same = sum(r["sameSectorCount"] for r in recs)
        top_names = ", ".join(r["name"] for r in recs) or "chưa xác định"

        if p == "industrial":
            p2_detail = f"Nhóm 3 xã có {total_schools} trường học ({total_he} ĐH/CĐ/nghề) và {total_comps} DN mẫu tạo nguồn cung lao động & hệ sinh thái phụ trợ."
            p3_detail = (
                f"Ưu tiên cụm hiện hữu ({total_same} DN {sec} trong mẫu) để tận dụng chuỗi cung ứng & logistics."
                if sec else "Tận dụng lợi thế diện tích lớn và đầu mối giao thông, kết hợp tuyển dụng trực tiếp tại các trường ĐH/CĐ."
            )
        elif p == "service":
            p2_detail = f"Tổng cầu { _fmt_int(total_pop) } dân kết hợp {total_schools} cơ sở giáo dục ({total_he} ĐH/CĐ) tạo lượng khách hàng ổn định và nhân sự chuyên môn."
            p3_detail = "Lấp khoảng trống y tế/giáo dục/dịch vụ ở các phường đông dân nhưng tỷ lệ tiện ích trên 10.000 dân còn thấp."
        else:
            p2_detail = f"Tệp khách hàng {_fmt_int(total_pop)} dân cùng {total_schools} trường học ({total_he} ĐH/CĐ) thúc đẩy nhu cầu mua sắm, F&B hàng ngày."
            p3_detail = (
                f"Chú ý mức độ cạnh tranh ({total_same} DN {sec} mẫu trong Top 3) — nên chọn ngách sản phẩm hoặc khảo sát bán kính 1–3 km."
                if sec else "Kết hợp mật độ PoI thương mại cao và dư địa cạnh tranh thấp để tối ưu chi phí thuê mặt bằng."
            )

        pillars = [
            {
                "title": "1. Địa bàn trọng tâm",
                "detail": f"Ưu tiên {top_names} (tổng {_fmt_int(total_pop)} dân, điểm cơ hội {recs[0]['score'] if recs else 0}/100)."
                + (" Đã tăng trọng số nhân lực ĐH/CĐ." if talent_focus else ""),
            },
            {"title": "2. Nguồn nhân lực & hạ tầng", "detail": p2_detail},
            {"title": "3. Định vị cạnh tranh", "detail": p3_detail},
        ]

        risks = [
            f"Mẫu web gồm {_fmt_int(self.sample_companies)}/{_fmt_int(MACRO_2026['total_enterprises'])} DN toàn tỉnh (TĐTKT 2026: {_fmt_int(MACRO_2026['total_workers'])} lao động).",
            "Tọa độ DN mở rộng là mức xấp xỉ nội vùng xã/phường — cần khảo sát thực địa & giá thuê trước khi chốt mặt bằng.",
        ]

        actions: list[dict[str, Any]] = [
            {"type": "color_opportunity", "label": "Tô điểm cơ hội", "preset": p},
        ]
        if len(recs) >= 2:
            actions.append({"type": "compare_wards", "label": f"So sánh Top {len(recs)}", "ward_codes": [r["ward_code"] for r in recs]})
        if sec:
            actions.append({"type": "filter_sector", "label": f"Lọc DN {sec}", "sector": sec})
        elif recs:
            actions.append({"type": "fly_ward", "label": f"Xem {recs[0]['name']}", "ward_code": recs[0]["ward_code"]})

        mode, model_label = self._active_model_label()
        payload: dict[str, Any] = {
            "mode": "local_grounded",
            "model": "Rule-based Market Engine (local_grounded)",
            "preset": p,
            "targetSector": sec,
            "headline": headline,
            "pillars": pillars,
            "recommendations": recs,
            "risks": risks,
            "actions": actions,
            "meta": {
                "sampleCompanies": self.sample_companies,
                "multiSectorCompanies": self.multi_sector_count,
                "samplePois": self.sample_pois,
                "totalSchools": self.total_schools,
                "totalHigherEd": self.total_higher_ed,
                "macroTotalEnterprises": MACRO_2026["total_enterprises"],
                "macroTotalWorkers": MACRO_2026["total_workers"],
            },
        }

        if mode == "gemini_grounded":
            prompt = (
                "Bạn là cố vấn chiến lược thị trường tỉnh Hưng Yên. "
                f"{POST_MERGER_NOTE} "
                "CHỈ dùng đúng số liệu JSON sau, tuyệt đối không bịa số. "
                "Viết tiếng Việt tự nhiên, súc tích, không máy móc. Mỗi detail TỐI ĐA 1 câu ngắn (<= 24 từ). "
                'Trả về DUY NHẤT JSON: {"headline":"...","pillars":[{"title":"Địa bàn","detail":"..."},{"title":"Nhân lực","detail":"..."},{"title":"Cạnh tranh","detail":"..."}],"risks":["...","..."]}.\n'
                f"DỮ LIỆU: {json.dumps({'preset': p, 'sector': sec, 'talentFocus': talent_focus, 'top3': recs, 'macro2026': MACRO_2026, 'sample': payload['meta']}, ensure_ascii=False)}"
            )
            gem = self._try_gemini_json(prompt)
            if gem and isinstance(gem.get("pillars"), list) and len(gem["pillars"]) >= 2:
                payload["mode"] = "gemini_grounded"
                payload["model"] = model_label
                if isinstance(gem.get("headline"), str) and gem["headline"].strip():
                    payload["headline"] = gem["headline"].strip()
                payload["pillars"] = [
                    {"title": str(x.get("title") or ""), "detail": str(x.get("detail") or "")}
                    for x in gem["pillars"][:3]
                    if isinstance(x, dict)
                ]
                if isinstance(gem.get("risks"), list) and gem["risks"]:
                    payload["risks"] = [str(x) for x in gem["risks"][:2]]

        return payload

    def chat(
        self,
        message: str,
        history: list[dict[str, Any]] | None = None,
        context: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        self._ensure_loaded()
        ctx = context or {}
        norm = f" {normalize_vi(message)} "
        preset, target_sector, talent_focus, mentioned_codes = self._detect_intent(message, ctx)

        clean_history = [
            {"role": str(m.get("role", "user")), "text": str(m.get("text", ""))[:220]}
            for m in (history or [])
            if isinstance(m, dict) and m.get("inDomain", True) is not False
        ][-4:]
        has_valid_history = any(m["role"] == "user" for m in clean_history)

        if not self._is_in_domain(message, mentioned_codes, has_valid_history=has_valid_history):
            return {
                "mode": "local_grounded",
                "model": "Rule-based Market Engine (local_grounded)",
                "inDomain": False,
                "reply": (
                    "Mình chỉ hỗ trợ hỏi đáp trong phạm vi nghiên cứu thị trường tỉnh Hưng Yên "
                    f"(104 xã/phường, {_fmt_int(self.sample_companies)} DN đa lĩnh vực, "
                    f"{_fmt_int(self.sample_pois)} PoI, {_fmt_int(self.total_schools)} trường học, "
                    f"tham chiếu TĐTKT 2026: {_fmt_int(MACRO_2026['total_enterprises'])} DN)."
                ),
                "recommendations": [],
                "actions": [],
                "suggestions": [
                    "Phường Phố Hiến có gì nổi bật?",
                    "Đâu có nhiều trường ĐH/CĐ nhất?",
                    "So sánh Phố Hiến và Trần Lãm",
                ],
                "meta": {
                    "sampleCompanies": self.sample_companies,
                    "totalSchools": self.total_schools,
                    "totalHigherEd": self.total_higher_ed,
                },
            }

        ranked_retail = self._score_wards("retail", target_sector, False)
        ranked_ind = self._score_wards("industrial", target_sector, True)
        ranked_svc = self._score_wards("service", target_sector, True)
        by_code_retail = {r["ward_code"]: r for r in ranked_retail}
        by_code_ind = {r["ward_code"]: r for r in ranked_ind}
        by_code_svc = {r["ward_code"]: r for r in ranked_svc}

        is_greeting = any(k in norm for k in (" xin chao ", " chao ", " hello ", " hi ", " giup ")) and len(norm.strip()) <= 25
        is_compare_intent = any(k in norm for k in ("so sanh", "doi chieu", "khac gi", "chon cai nao", "hon"))
        is_clinic_intent = any(k in norm for k in ("phong kham", "benh vien", "nha thuoc", "y te"))
        is_sector_overview = len(mentioned_codes) == 0 and bool(self._SECTOR_OVERVIEW_RE.search(norm))
        is_poi_overview = len(mentioned_codes) == 0 and bool(self._POI_OVERVIEW_RE.search(norm))
        is_scale_intent = len(mentioned_codes) == 0 and not is_sector_overview and not is_poi_overview and bool(self._SCALE_INTENT_RE.search(norm))
        is_pop_rank = len(mentioned_codes) == 0 and any(k in norm for k in ("dong dan nhat", "dan so cao nhat", "nhieu dan nhat", "top dan so"))
        is_dens_rank = len(mentioned_codes) == 0 and any(k in norm for k in ("mat do cao nhat", "mat do dan so cao nhat", "top mat do"))
        is_area_rank = len(mentioned_codes) == 0 and any(k in norm for k in ("dien tich lon nhat", "rong nhat", "top dien tich"))
        is_comp_rank = len(mentioned_codes) == 0 and not is_sector_overview and bool(
            re.search(r"\b(?:xa|phuong|dia ban|khu vuc|dau|noi nao)\b.*\bnhieu\s+(?:doanh nghiep|cong ty|dn)\b", norm)
        )
        is_poi_rank = len(mentioned_codes) == 0 and not is_poi_overview and bool(
            re.search(r"\b(?:xa|phuong|dia ban|khu vuc|dau|noi nao)\b.*\bnhieu\s+(?:poi|tien ich)\b", norm)
        )
        is_edu_intent = bool(self._EDU_INTENT_RE.search(norm)) and not is_clinic_intent and not is_compare_intent and not is_sector_overview

        province_stats = self._province_stats_snapshot()

        recs: list[dict[str, Any]] = []
        actions: list[dict[str, Any]] = []
        reply = ""

        if is_greeting:
            reply = (
                f"Chào bạn! Mình nắm dữ liệu Hưng Yên gồm 104 xã/phường, {_fmt_int(self.sample_companies)} DN "
                f"({self.multi_sector_count} đa lĩnh vực), {_fmt_int(self.sample_pois)} PoI và "
                f"{_fmt_int(self.total_schools)} trường học ({self.total_higher_ed} ĐH/CĐ/nghề). Bạn muốn phân tích địa bàn hay ngành nào?"
            )
        elif is_sector_overview:
            known_sectors = [s for s in province_stats["sectorBreakdown"] if s["sector"] != "Chưa xác định"]
            top5 = known_sectors[:5]
            if top5:
                lead = top5[0]
                detail_str = "; ".join(
                    f"{s['sector']} ({_fmt_int(s['multiSectorCount'])} lượt đa ngành · {_fmt_int(s['primaryCount'])} DN ngành chính)"
                    for s in top5
                )
                reply = (
                    f"Trên mẫu {_fmt_int(self.sample_companies)} DN đã phân ngành chi tiết tại Hưng Yên "
                    f"({self.multi_sector_count} DN đa lĩnh vực), dẫn đầu là {lead['sector']} "
                    f"({_fmt_int(lead['multiSectorCount'])} lượt). Top 5 lĩnh vực: {detail_str}. "
                    f"(Tham chiếu TĐTKT 2026: toàn tỉnh có {_fmt_int(MACRO_2026['total_enterprises'])} DN — số liệu phân ngành theo toàn bộ TĐTKT chưa công bố trong web)."
                )
                top_wards = self._score_wards("industrial" if lead["sector"] in INDUSTRIAL_SECTORS else "retail", lead["sector"], False)[:3]
                recs = [{**r, "reason": self._build_reason(r, "retail", lead["sector"])} for r in top_wards]
                actions = [{"type": "filter_sector", "label": f"Lọc DN {lead['sector']}", "sector": lead["sector"]}]
            else:
                reply = f"Chưa có dữ liệu phân ngành trong mẫu {_fmt_int(self.sample_companies)} DN hiện tại."
        elif is_poi_overview:
            top5 = province_stats["poiBreakdown"][:5]
            detail_str = "; ".join(f"{p['label']} ({_fmt_int(p['count'])})" for p in top5)
            reply = (
                f"Trong {_fmt_int(self.sample_pois)} tiện ích PoI tại Hưng Yên (OSM), "
                f"các nhóm lớn nhất gồm: {detail_str}."
            )
        elif is_scale_intent:
            st = {x["tier"]: x["count"] for x in province_stats["sizeTierBreakdown"]}
            avg_w = str(province_stats["macroAvgWorkersPerEnterprise"]).replace(".", ",")
            hi_items = province_stats["publicScaleHighlights"][:4]
            hi_str = ""
            if hi_items:
                hi_str = " Tiêu biểu có số liệu công khai (" + str(province_stats["publicScaleCount"]) + " DN): " + "; ".join(
                    f"{x['name']} ({', '.join(v for v in (x['public_employees'], x['public_revenue_or_capital']) if v)})"
                    for x in hi_items
                ) + "."
            reply = (
                f"Về quy mô doanh nghiệp: trong {_fmt_int(self.sample_companies)} DN mẫu, có "
                f"{_fmt_int(st.get('1_large_fdi_or_major_plant', 0))} DN Lớn/FDI & nhà máy trọng điểm, "
                f"{_fmt_int(st.get('2_medium_industrial_park', 0))} DN Vừa trong KCN, "
                f"{_fmt_int(st.get('3_sme_outside_ip', 0))} SME ngoài KCN và "
                f"{_fmt_int(st.get('unclassified', 0))} DN chưa công khai quy mô."
                f"{hi_str} "
                "CSDL đăng ký DN công khai tại Việt Nam không công bố doanh thu và số nhân sự từng DN tư nhân; "
                f"tham chiếu TĐTKT 2026 toàn tỉnh có {_fmt_int(MACRO_2026['total_workers'])} lao động / {_fmt_int(MACRO_2026['total_enterprises'])} DN (bình quân ~{avg_w} lao động/DN)."
            )
        elif is_pop_rank or is_dens_rank or is_area_rank or is_comp_rank or is_poi_rank:
            if is_pop_rank:
                top_w = sorted(ranked_retail, key=lambda x: -x["population"])[:3]
                label_txt = "đông dân nhất"
                fmt_row = lambda r: f"{r['name']} ({_fmt_int(r['population'])} dân)"
            elif is_dens_rank:
                top_w = sorted(ranked_retail, key=lambda x: -x["density"])[:3]
                label_txt = "có mật độ dân số cao nhất"
                fmt_row = lambda r: f"{r['name']} ({_fmt_int(r['density'])} người/km²)"
            elif is_area_rank:
                top_w = sorted(ranked_retail, key=lambda x: -x["area_km2"])[:3]
                label_txt = "có diện tích lớn nhất"
                fmt_row = lambda r: f"{r['name']} ({r['area_km2']} km²)"
            elif is_comp_rank:
                top_w = sorted(ranked_retail, key=lambda x: (-x["companyCount"], -x["population"]))[:3]
                label_txt = "có nhiều doanh nghiệp mẫu nhất"
                fmt_row = lambda r: f"{r['name']} ({r['companyCount']} DN)"
            else:
                top_w = sorted(ranked_retail, key=lambda x: (-x["poiCount"], -x["population"]))[:3]
                label_txt = "có nhiều tiện ích PoI nhất"
                fmt_row = lambda r: f"{r['name']} ({_fmt_int(r['poiCount'])} PoI)"
            reply = f"Top 3 xã/phường {label_txt} tỉnh Hưng Yên: " + "; ".join(fmt_row(r) for r in top_w) + "."
            recs = [{**r, "reason": self._build_reason(r, "retail", None)} for r in top_w]
            actions = [{"type": "compare_wards", "label": "So sánh Top 3", "ward_codes": [r["ward_code"] for r in top_w]}]
        elif len(mentioned_codes) == 1 and not is_compare_intent:
            wc = mentioned_codes[0]
            wr = by_code_retail[wc]
            wi = by_code_ind[wc]
            ws = by_code_svc[wc]
            top_sec = ", ".join(wr["topSectors"]) if wr["topSectors"] else "chưa rõ"
            reply = (
                f"{wr['name']} có {_fmt_int(wr['population'])} dân (mật độ {_fmt_int(wr['density'])} người/km², "
                f"{wr['area_km2']} km²), {wr['companyCount']} DN mẫu (nổi bật: {top_sec}), "
                f"{wr['poiCount']} PoI và {wr['schoolCount']} trường ({wr['higherEdCount']} ĐH/CĐ/nghề). "
                f"Điểm cơ hội: Bán lẻ {wr['score']}/100 · Sản xuất {wi['score']}/100 · Dịch vụ {ws['score']}/100."
            )
            recs = [
                {**wr, "reason": self._build_reason(wr, "retail", target_sector)},
            ]
            actions = [{"type": "fly_ward", "label": f"Bay tới {wr['name']}", "ward_code": wc}]
        elif is_compare_intent and (len(mentioned_codes) >= 2 or len(ctx.get("compareWardCodes") or []) >= 2):
            codes = mentioned_codes[:3] if len(mentioned_codes) >= 2 else [str(c) for c in ctx["compareWardCodes"] if str(c) in by_code_retail][:3]
            items = [by_code_retail[c] for c in codes if c in by_code_retail]
            pop_win = max(items, key=lambda x: x["population"])
            dn_win = max(items, key=lambda x: x["companyCount"])
            edu_win = max(items, key=lambda x: (x["higherEdCount"], x["schoolCount"]))
            reply = (
                f"Đối chiếu {', '.join(x['name'] for x in items)}: "
                f"dân số cao nhất là {pop_win['name']} ({_fmt_int(pop_win['population'])}); "
                f"DN mẫu nhiều nhất là {dn_win['name']} ({dn_win['companyCount']} DN); "
                f"nguồn nhân lực mạnh nhất là {edu_win['name']} ({edu_win['schoolCount']} trường, {edu_win['higherEdCount']} ĐH/CĐ)."
            )
            recs = [{**x, "reason": self._build_reason(x, "retail", None)} for x in items]
            actions = [{"type": "compare_wards", "label": "Mở bảng so sánh", "ward_codes": [x["ward_code"] for x in items]}]
        elif is_edu_intent:
            edu_top = sorted(ranked_retail, key=lambda x: (-x["higherEdCount"], -x["schoolCount"], -x["population"]))[:3]
            reply = (
                "Top 3 địa bàn có nguồn nhân lực & cơ sở đào tạo nổi bật nhất Hưng Yên (theo OSM): "
                + "; ".join(f"{r['name']} ({r['higherEdCount']} ĐH/CĐ, {r['schoolCount']} trường)" for r in edu_top)
                + f". Toàn tỉnh ghi nhận {_fmt_int(self.total_schools)} trường học ({self.total_higher_ed} ĐH/CĐ/nghề)."
            )
            recs = [{**r, "reason": f"{r['higherEdCount']} ĐH/CĐ · {r['schoolCount']} trường · {_fmt_int(r['population'])} dân"} for r in edu_top]
            actions = [
                {"type": "compare_wards", "label": "So sánh Top 3", "ward_codes": [r["ward_code"] for r in edu_top]},
                {"type": "color_opportunity", "label": "Tô điểm cơ hội", "preset": "industrial"},
            ]
        else:
            adv = self.advise(message, ctx)
            reply = adv["summary"]
            if adv.get("insights"):
                reply += " " + adv["insights"][0]
            recs = adv.get("recommendations", [])
            actions = adv.get("actions", [])

        mode, model_label = self._active_model_label()
        if mode == "gemini_grounded" and not is_greeting:
            prompt = (
                "Bạn là trợ lý phân tích thị trường tỉnh Hưng Yên. "
                f"{POST_MERGER_NOTE} "
                "Câu hỏi này ĐÃ được hệ thống xác nhận nằm trong phạm vi dữ liệu Hưng Yên — "
                "KHÔNG được từ chối hay nói ngoài phạm vi. "
                "Trả lời trực tiếp câu hỏi bằng tiếng Việt tự nhiên trong 2-3 câu ngắn gọn, "
                "CHỈ dùng đúng số liệu trong answerSeed và JSON DỮ LIỆU bên dưới, không bịa số liệu, không lặp mẫu câu máy móc. "
                "Khi được hỏi về lĩnh vực/ngành doanh nghiệp, nhóm PoI, hoặc xếp hạng xã/phường, BẮT BUỘC trích dẫn trực tiếp số liệu từ provinceStats.sectorBreakdown, provinceStats.poiBreakdown và provinceStats.topBy* (ghi rõ trên mẫu 1.901 DN đa lĩnh vực đã phân ngành, có thể chú thích tham chiếu TĐTKT 2026: 17.650 DN) — TUYỆT ĐỐI KHÔNG nói rằng chưa có dữ liệu phân loại lĩnh vực. "
                'Trả về DUY NHẤT JSON: {"reply": "..."}.\n'
                f"HỎI: {message}\nLỊCH SỬ: {json.dumps(clean_history, ensure_ascii=False)}\n"
                f"DỮ LIỆU: {json.dumps({'answerSeed': reply, 'sector': target_sector, 'recommendations': recs, 'provinceStats': province_stats, 'macro2026': MACRO_2026}, ensure_ascii=False)}"
            )
            gem = self._try_gemini_json(prompt)
            if gem and isinstance(gem.get("reply"), str) and gem["reply"].strip():
                return {
                    "mode": "gemini_grounded",
                    "model": model_label,
                    "inDomain": True,
                    "reply": gem["reply"].strip(),
                    "recommendations": recs,
                    "actions": actions,
                    "suggestions": [],
                    "meta": {
                        "sampleCompanies": self.sample_companies,
                        "totalSchools": self.total_schools,
                        "totalHigherEd": self.total_higher_ed,
                    },
                }

        return {
            "mode": "local_grounded",
            "model": "Rule-based Market Engine (local_grounded)",
            "inDomain": True,
            "reply": reply,
            "recommendations": recs,
            "actions": actions,
            "suggestions": [],
            "meta": {
                "sampleCompanies": self.sample_companies,
                "totalSchools": self.total_schools,
                "totalHigherEd": self.total_higher_ed,
            },
        }
