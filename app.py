"""Zero-dependency HTTP & SQLite Analytics API server for AgroRisk MY.

Run:
    python app.py
Then open http://127.0.0.1:8085 in your browser.
"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import urllib.parse

from agro_lab.model import (
    load_food_data,
    monte_carlo_grocery_var,
    run_sql_query,
    simulate_supply_shock,
)

WEB_DIR = Path(__file__).resolve().parent / "web"


class AgroRiskHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def _send_json(self, payload: dict, status: int = 200) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json({"status": "ok", "engine": "sqlite-numpy-agrorisk-my"})
            return
        if parsed.path == "/api/data":
            self._send_json({"rows": load_food_data()})
            return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(body.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json({"error": "Invalid JSON body"}, status=400)
            return

        try:
            if parsed.path == "/api/shock":
                res = simulate_supply_shock(
                    year=int(data.get("year", 2026)),
                    elnino_severity=float(data.get("elnino_severity", 0.0)),
                    flood_severity=float(data.get("flood_severity", 0.0)),
                    usd_myr=float(data.get("usd_myr", 4.42)),
                    feed_spike_pct=float(data.get("feed_spike_pct", 0.0)),
                    export_ban_active=bool(data.get("export_ban_active", False)),
                )
                self._send_json(res)
                return

            if parsed.path == "/api/montecarlo":
                res = monte_carlo_grocery_var(
                    elnino_mean=float(data.get("elnino_mean", 0.4)),
                    flood_mean=float(data.get("flood_mean", 0.3)),
                    usd_myr_mean=float(data.get("usd_myr_mean", 4.55)),
                    n_runs=min(2000, int(data.get("n_runs", 1000))),
                )
                self._send_json(res)
                return

            if parsed.path == "/api/sql":
                self._send_json(run_sql_query(str(data.get("sql", ""))))
                return

            self._send_json({"error": "Not found"}, status=404)
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=400)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run AgroRisk MY web server.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address")
    parser.add_argument("--port", type=int, default=8085, help="Port number")
    args = parser.parse_args()

    os.chdir(str(Path(__file__).resolve().parent))
    server = ThreadingHTTPServer((args.host, args.port), AgroRiskHandler)
    print(f"AgroRisk MY running at http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down AgroRisk MY.")
        server.server_close()


if __name__ == "__main__":
    main()
