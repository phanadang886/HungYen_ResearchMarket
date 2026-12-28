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


if __name__ == "__main__":
    unittest.main()
