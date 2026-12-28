import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import create_app  # noqa: E402


class BackendApiTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.data_dir = Path(self._tmp.name)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_health_ok(self) -> None:
        client = TestClient(create_app(self.data_dir))
        res = client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {"status": "ok"})

    def test_layers_missing_manifest_returns_empty_fallback(self) -> None:
        client = TestClient(create_app(self.data_dir))
        res = client.get("/api/layers")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(
            res.json(),
            {"province": None, "updatedAt": None, "complete": False, "layers": []},
        )

    def test_layers_corrupt_manifest_returns_empty_fallback(self) -> None:
        (self.data_dir / "layers.json").write_text("{invalid json", encoding="utf-8")
        client = TestClient(create_app(self.data_dir))
        res = client.get("/api/layers")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(
            res.json(),
            {"province": None, "updatedAt": None, "complete": False, "layers": []},
        )

    def test_layers_valid_manifest_returns_parsed_json(self) -> None:
        manifest = {
            "province": {"code": "33", "name": "Hưng Yên"},
            "updatedAt": "2026-12-22T00:00:00Z",
            "complete": True,
            "layers": [{"id": "province", "featureCount": 1}],
        }
        (self.data_dir / "layers.json").write_text(
            json.dumps(manifest, ensure_ascii=False), encoding="utf-8"
        )
        client = TestClient(create_app(self.data_dir))
        res = client.get("/api/layers")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), manifest)

    def test_static_geojson_gzip_cache_and_cors_headers(self) -> None:
        payload = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "properties": {"name": f"Feature {i}", "note": "hung yen market research"},
                    "geometry": {"type": "Point", "coordinates": [106.05, 20.65]},
                }
                for i in range(40)
            ],
        }
        (self.data_dir / "test.geojson").write_text(
            json.dumps(payload, ensure_ascii=False), encoding="utf-8"
        )
        client = TestClient(create_app(self.data_dir))
        res = client.get(
            "/data/test.geojson",
            headers={
                "Accept-Encoding": "gzip",
                "Origin": "http://localhost:5173",
            },
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn("application/geo+json", res.headers.get("content-type", ""))
        self.assertEqual(res.headers.get("content-encoding"), "gzip")
        self.assertIn("max-age=", res.headers.get("cache-control", ""))
        self.assertEqual(
            res.headers.get("access-control-allow-origin"), "http://localhost:5173"
        )

    def test_cors_preflight_options_layers(self) -> None:
        client = TestClient(create_app(self.data_dir))
        res = client.options(
            "/api/layers",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(
            res.headers.get("access-control-allow-origin"), "http://localhost:5173"
        )

    def test_cors_allows_vite_preview_origin(self) -> None:
        with patch.dict(os.environ, {"CORS_ORIGINS": ""}, clear=False):
            client = TestClient(create_app(self.data_dir))
            opt = client.options(
                "/api/layers",
                headers={
                    "Origin": "http://localhost:4173",
                    "Access-Control-Request-Method": "GET",
                },
            )
            self.assertEqual(opt.status_code, 200)
            self.assertEqual(
                opt.headers.get("access-control-allow-origin"), "http://localhost:4173"
            )
            get_res = client.get(
                "/api/layers",
                headers={"Origin": "http://localhost:4173"},
            )
            self.assertEqual(get_res.status_code, 200)
            self.assertEqual(
                get_res.headers.get("access-control-allow-origin"), "http://localhost:4173"
            )

    def _seed_ai_data(self) -> None:
        wards = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "properties": {"ward_code": "101", "name": "Phường A", "population": 50000, "density": 3000, "area_km2": 16.7},
                    "geometry": {"type": "Polygon", "coordinates": [[[106.0, 20.6], [106.1, 20.6], [106.1, 20.7], [106.0, 20.7], [106.0, 20.6]]]},
                },
                {
                    "type": "Feature",
                    "properties": {"ward_code": "102", "name": "Xã B", "population": 20000, "density": 1000, "area_km2": 20.0},
                    "geometry": {"type": "Polygon", "coordinates": [[[106.1, 20.6], [106.2, 20.6], [106.2, 20.7], [106.1, 20.7], [106.1, 20.6]]]},
                },
            ],
        }
        companies = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "properties": {"company_id": "c1", "name": "Cty SX A", "sector": "Sản xuất", "sectors": ["Sản xuất", "Thương mại"], "ward_code": "101"},
                    "geometry": {"type": "Point", "coordinates": [106.05, 20.65]},
                }
            ],
        }
        pois = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "properties": {"osm_id": "n1", "name": "Đại học Mẫu", "category": "education", "edu_level": "higher_ed", "ward_code": "101"},
                    "geometry": {"type": "Point", "coordinates": [106.04, 20.64]},
                },
                {
                    "type": "Feature",
                    "properties": {"osm_id": "n2", "name": "THPT B", "category": "education", "edu_level": "high_school", "ward_code": "102"},
                    "geometry": {"type": "Point", "coordinates": [106.14, 20.64]},
                },
            ],
        }
        (self.data_dir / "wards.geojson").write_text(json.dumps(wards, ensure_ascii=False), encoding="utf-8")
        (self.data_dir / "companies.geojson").write_text(json.dumps(companies, ensure_ascii=False), encoding="utf-8")
        (self.data_dir / "pois.geojson").write_text(json.dumps(pois, ensure_ascii=False), encoding="utf-8")

    def test_ai_advise_industrial_with_talent(self) -> None:
        self._seed_ai_data()
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            client = TestClient(create_app(self.data_dir))
            res = client.post("/api/ai/advise", json={"question": "Mở nhà xưởng sản xuất gần trường đại học nhân lực"})
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["mode"], "local_grounded")
        self.assertEqual(body["preset"], "industrial")
        self.assertEqual(body["targetSector"], "Sản xuất")
        self.assertEqual(body["recommendations"][0]["ward_code"], "101")
        self.assertEqual(body["recommendations"][0]["higherEdCount"], 1)
        self.assertGreaterEqual(len(body["actions"]), 2)

    def test_ai_advise_retail_and_validation(self) -> None:
        self._seed_ai_data()
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            client = TestClient(create_app(self.data_dir))
            bad = client.post("/api/ai/advise", json={"question": "   "})
            self.assertEqual(bad.status_code, 400)
            ok = client.post("/api/ai/advise", json={"question": "Nên mở cửa hàng bán lẻ ở đâu?"})
            self.assertEqual(ok.status_code, 200)
            self.assertEqual(ok.json()["preset"], "retail")
            self.assertEqual(ok.json()["meta"]["macroTotalEnterprises"], 17650)

    def test_ai_strategy_and_chat_domain_guard(self) -> None:
        self._seed_ai_data()
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            client = TestClient(create_app(self.data_dir))
            st = client.post(
                "/api/ai/strategy",
                json={"preset": "industrial", "targetSector": "Sản xuất", "talentFocus": True},
            )
            self.assertEqual(st.status_code, 200)
            st_body = st.json()
            self.assertEqual(st_body["preset"], "industrial")
            self.assertEqual(len(st_body["pillars"]), 3)
            self.assertIn("local_grounded", st_body["model"])

            chat_ok = client.post("/api/ai/chat", json={"message": "Phường A có bao nhiêu trường đại học?"})
            self.assertEqual(chat_ok.status_code, 200)
            self.assertTrue(chat_ok.json()["inDomain"])
            self.assertIn("Phường A", chat_ok.json()["reply"])

            chat_edu = client.post("/api/ai/chat", json={"message": "Đâu có nhiều trường ĐH/CĐ nhất?"})
            self.assertEqual(chat_edu.status_code, 200)
            self.assertTrue(chat_edu.json()["inDomain"])
            self.assertEqual(chat_edu.json()["recommendations"][0]["higherEdCount"], 1)

            chat_cmp = client.post("/api/ai/chat", json={"message": "So sánh Phường A và Xã B"})
            self.assertEqual(chat_cmp.status_code, 200)
            self.assertTrue(chat_cmp.json()["inDomain"])
            self.assertIn("Phường A", chat_cmp.json()["reply"])
            self.assertIn("Xã B", chat_cmp.json()["reply"])

            chat_off = client.post("/api/ai/chat", json={"message": "Cách nấu phở bò ngon nhất?"})
            self.assertEqual(chat_off.status_code, 200)
            self.assertFalse(chat_off.json()["inDomain"])
            self.assertGreaterEqual(len(chat_off.json()["suggestions"]), 1)

            chat_off2 = client.post("/api/ai/chat", json={"message": "hoàng sa trường sa của ai"})
            self.assertEqual(chat_off2.status_code, 200)
            self.assertFalse(chat_off2.json()["inDomain"])

            bad = client.post("/api/ai/chat", json={"message": "   "})
            self.assertEqual(bad.status_code, 400)

    def test_ai_chat_sector_poi_and_rankings(self) -> None:
        self._seed_ai_data()
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            client = TestClient(create_app(self.data_dir))
            sec = client.post("/api/ai/chat", json={"message": "lĩnh vực nào có nhiều doanh nghiệp hoạt động nhất"})
            self.assertEqual(sec.status_code, 200)
            sec_body = sec.json()
            self.assertTrue(sec_body["inDomain"])
            self.assertIn("Sản xuất", sec_body["reply"])
            self.assertIn("Thương mại", sec_body["reply"])
            self.assertNotIn("chưa cung cấp chi tiết phân loại", sec_body["reply"].lower())

            pop = client.post("/api/ai/chat", json={"message": "xã nào đông dân nhất"})
            self.assertEqual(pop.status_code, 200)
            self.assertTrue(pop.json()["inDomain"])
            self.assertIn("Phường A", pop.json()["reply"])

            poi = client.post("/api/ai/chat", json={"message": "loại poi nào nhiều nhất"})
            self.assertEqual(poi.status_code, 200)
            self.assertTrue(poi.json()["inDomain"])
            self.assertIn("Giáo dục", poi.json()["reply"])

            scale = client.post("/api/ai/chat", json={"message": "quy mô nhân sự và doanh thu doanh nghiệp Hưng Yên thế nào?"})
            self.assertEqual(scale.status_code, 200)
            self.assertTrue(scale.json()["inDomain"])
            self.assertIn("29,4", scale.json()["reply"])
            self.assertIn("không công bố doanh thu", scale.json()["reply"])


if __name__ == "__main__":
    unittest.main()
