"""End-to-end integration tests for AgroRisk MY web server, SQL/Shock APIs, and DOM wiring."""

import json
from pathlib import Path
import re
import threading
import unittest
import urllib.request
from http.server import ThreadingHTTPServer

from app import AgroRiskHandler

ROOT = Path(__file__).resolve().parent.parent


class TestAgroRiskServerAndFrontend(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), AgroRiskHandler)
        cls.port = cls.server.server_address[1]
        cls.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()

    def _post(self, path: str, payload: dict) -> dict:
        req = urllib.request.Request(
            f"http://127.0.0.1:{self.port}{path}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with self.opener.open(req) as resp:
            self.assertEqual(resp.status, 200)
            return json.loads(resp.read().decode("utf-8"))

    def test_dom_element_ids_exist(self) -> None:
        html = (ROOT / "web" / "index.html").read_text(encoding="utf-8")
        html_ids = set(re.findall(r'id="([^"]+)"', html))
        for js_file in (ROOT / "web" / "js").glob("*.js"):
            src = js_file.read_text(encoding="utf-8")
            for target_id in re.findall(r'getElementById\("([^"]+)"\)', src):
                self.assertIn(
                    target_id,
                    html_ids,
                    f"{js_file.name} references missing HTML id '{target_id}'",
                )

    def test_static_assets_served(self) -> None:
        assets = [
            "/",
            "/styles.css",
            "/js/main.js",
            "/js/dataset.js",
            "/js/ssr-overview-ui.js",
            "/js/shock-sim-ui.js",
            "/js/sql-insights-ui.js",
            "/api/health",
            "/api/data",
        ]
        for path in assets:
            with self.opener.open(f"http://127.0.0.1:{self.port}{path}") as resp:
                self.assertEqual(resp.status, 200)
                if path.endswith(".js"):
                    self.assertIn("javascript", resp.headers.get("Content-Type", ""))
                self.assertGreater(len(resp.read()), 0)

    def test_api_endpoints(self) -> None:
        sh = self._post(
            "/api/shock",
            {"elnino_severity": 0.7, "flood_severity": 0.5, "usd_myr": 4.75, "export_ban_active": True},
        )
        self.assertGreater(sh["basket_delta_pct"], 15.0)

        mc = self._post("/api/montecarlo", {"elnino_mean": 0.5, "flood_mean": 0.4, "n_runs": 500})
        self.assertGreater(mc["p95_var_rm"], mc["mean_basket_rm"])

        sq = self._post(
            "/api/sql",
            {"sql": "SELECT commodity, ssr_pct FROM malaysia_food_security WHERE year = 2026 ORDER BY ssr_pct ASC LIMIT 3"},
        )
        self.assertEqual(sq["row_count"], 3)


if __name__ == "__main__":
    unittest.main(verbosity=2)
