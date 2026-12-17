"""Unit tests verifying Malaysia food security CSV, 6 SQLite queries, shock model & Monte Carlo."""

from pathlib import Path
import unittest

from agro_lab.model import (
    build_sqlite_db,
    load_food_data,
    monte_carlo_grocery_var,
    run_sql_query,
    security_tier,
    simulate_supply_shock,
)

SQL_FILE = Path(__file__).resolve().parent.parent / "sql" / "food_security_queries.sql"


class TestAgroRiskMY(unittest.TestCase):
    def test_csv_integrity(self) -> None:
        rows = load_food_data()
        # 12 commodities x 6 years (2021-2026) = 72 rows
        self.assertEqual(len(rows), 72)
        self.assertEqual(len({r["commodity"] for r in rows}), 12)
        self.assertEqual({r["year"] for r in rows}, {2021, 2022, 2023, 2024, 2025, 2026})

    def test_all_six_sql_queries_in_sqlite(self) -> None:
        raw = SQL_FILE.read_text(encoding="utf-8")
        stmts = []
        for chunk in raw.split(";"):
            lines = [ln for ln in chunk.splitlines() if not ln.strip().startswith("--")]
            s = "\n".join(lines).strip()
            if s:
                stmts.append(s)
        self.assertEqual(len(stmts), 6)

        conn = build_sqlite_db()
        try:
            for idx, stmt in enumerate(stmts, 1):
                res = run_sql_query(stmt, conn)
                self.assertGreater(res["row_count"], 0, f"SQL Q{idx} returned 0 rows")
        finally:
            conn.close()

    def test_shock_increases_import_bill_and_basket(self) -> None:
        base = simulate_supply_shock(year=2026)
        self.assertAlmostEqual(base["basket_delta_pct"], 0.0, places=2)
        # National food import bill around RM 78-85B
        self.assertGreater(base["base_national_bill_rm_bn"], 70.0)
        self.assertLess(base["base_national_bill_rm_bn"], 95.0)

        crisis = simulate_supply_shock(
            year=2026,
            elnino_severity=0.8,
            flood_severity=0.7,
            usd_myr=4.80,
            feed_spike_pct=30.0,
            export_ban_active=True,
        )
        self.assertGreater(crisis["shock_national_bill_rm_bn"], base["base_national_bill_rm_bn"] + 10.0)
        self.assertGreater(crisis["basket_delta_pct"], 18.0)

    def test_monte_carlo_var_ordering(self) -> None:
        mc = monte_carlo_grocery_var(elnino_mean=0.5, flood_mean=0.4, usd_myr_mean=4.65, n_runs=1000, seed=7)
        self.assertGreater(mc["mean_basket_rm"], mc["base_basket_rm"])
        self.assertGreater(mc["p95_var_rm"], mc["mean_basket_rm"])
        self.assertGreaterEqual(mc["max_stress_rm"], mc["p95_var_rm"])

    def test_security_tiers(self) -> None:
        self.assertEqual(security_tier(95.1), "Secure")
        self.assertEqual(security_tier(58.6), "Moderate Deficit")
        self.assertEqual(security_tier(32.1), "High Deficit")
        self.assertEqual(security_tier(17.3), "Critical Import Dependence")


if __name__ == "__main__":
    unittest.main(verbosity=2)
