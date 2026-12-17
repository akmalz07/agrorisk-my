"""Food Security Data Pipeline, SQLite Engine, Supply-Shock & Monte Carlo VaR Simulator."""

from __future__ import annotations

import csv
from pathlib import Path
import sqlite3
from typing import Dict, List, Optional
import numpy as np

DATA_CSV = Path(__file__).resolve().parent.parent / "data" / "malaysia_food_security.csv"

# Typical Malaysian M40/B40 family-of-4 monthly grocery basket quantities (kg / trays / L)
MONTHLY_BASKET_QTY: Dict[str, float] = {
    "Rice (Beras)": 18.0,
    "Chicken (Ayam)": 9.0,
    "Chicken Eggs (Telur)": 3.0,
    "Beef (Daging Lembu)": 2.0,
    "Marine Fish (Ikan)": 5.0,
    "Fresh Milk (Susu)": 6.0,
    "Red Chili (Cili Merah)": 1.5,
    "Red Onion (Bawang)": 3.0,
    "Leafy Greens (Sayur)": 8.0,
    "Wheat Flour (Tepung)": 3.0,
    "Palm Cooking Oil": 4.0,
}

# Total Malaysia food & agri-food import baseline multiplier (covers processed/cocoa/fruits/etc. -> ~RM 78B)
NATIONAL_BILL_SCALE = 2.45


def security_tier(ssr_pct: float) -> str:
    if ssr_pct >= 90.0:
        return "Secure"
    if ssr_pct >= 50.0:
        return "Moderate Deficit"
    if ssr_pct >= 20.0:
        return "High Deficit"
    return "Critical Import Dependence"


def load_food_data(csv_path: Path = DATA_CSV) -> List[Dict[str, object]]:
    rows: List[Dict[str, object]] = []
    with open(csv_path, "r", encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            ssr = float(r["ssr_pct"])
            rows.append(
                {
                    "commodity": r["commodity"],
                    "category": r["category"],
                    "year": int(r["year"]),
                    "production_kt": float(r["production_kt"]),
                    "import_kt": float(r["import_kt"]),
                    "ssr_pct": ssr,
                    "import_dependency_pct": round(max(0.0, 100.0 - ssr), 1),
                    "import_bill_rm_m": float(r["import_bill_rm_m"]),
                    "retail_price_rm": float(r["retail_price_rm"]),
                    "unit": r["unit"],
                    "fx_beta": float(r["fx_beta"]),
                    "elnino_beta": float(r["elnino_beta"]),
                    "flood_beta": float(r["flood_beta"]),
                    "feed_beta": float(r["feed_beta"]),
                    "top_supplier": r["top_supplier"],
                    "security_tier": security_tier(ssr),
                }
            )
    return rows


def build_sqlite_db(rows: Optional[List[Dict[str, object]]] = None) -> sqlite3.Connection:
    data = rows if rows is not None else load_food_data()
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE malaysia_food_security (
            commodity TEXT NOT NULL,
            category TEXT NOT NULL,
            year INTEGER NOT NULL,
            production_kt REAL NOT NULL,
            import_kt REAL NOT NULL,
            ssr_pct REAL NOT NULL,
            import_bill_rm_m REAL NOT NULL,
            retail_price_rm REAL NOT NULL,
            unit TEXT NOT NULL,
            fx_beta REAL NOT NULL,
            elnino_beta REAL NOT NULL,
            flood_beta REAL NOT NULL,
            feed_beta REAL NOT NULL,
            top_supplier TEXT NOT NULL
        )
        """
    )
    conn.executemany(
        """
        INSERT INTO malaysia_food_security VALUES (
            :commodity, :category, :year, :production_kt, :import_kt,
            :ssr_pct, :import_bill_rm_m, :retail_price_rm, :unit,
            :fx_beta, :elnino_beta, :flood_beta, :feed_beta, :top_supplier
        )
        """,
        data,
    )
    conn.commit()
    return conn


def run_sql_query(sql: str, conn: Optional[sqlite3.Connection] = None) -> Dict[str, object]:
    cleaned = sql.strip().rstrip(";")
    first = cleaned.split()[0].upper() if cleaned else ""
    if first not in ("SELECT", "WITH"):
        raise ValueError("Only read-only SELECT / WITH queries are permitted.")
    own = conn is None
    db = conn if conn is not None else build_sqlite_db()
    try:
        cur = db.execute(cleaned)
        cols = [d[0] for d in cur.description] if cur.description else []
        res = [dict(r) for r in cur.fetchall()]
        return {"columns": cols, "rows": res, "row_count": len(res)}
    finally:
        if own:
            db.close()


def simulate_supply_shock(
    year: int = 2026,
    elnino_severity: float = 0.0,     # 0.0 (normal) to 1.0 (severe El Nino drought)
    flood_severity: float = 0.0,      # 0.0 (normal) to 1.0 (major Kedah/Kelantan monsoon flood)
    usd_myr: float = 4.42,            # baseline RM 4.42 / USD
    feed_spike_pct: float = 0.0,      # 0% to 60% global grain/feed cost spike
    export_ban_active: bool = False,  # e.g., India rice/onion export curb
) -> Dict[str, object]:
    """Propagate climate, currency & trade shocks to retail grocery prices & Malaysia's import bill."""
    base_rows = [r for r in load_food_data() if r["year"] == year]
    fx_shock = max(-0.15, (usd_myr - 4.42) / 4.42)
    feed_shock = max(0.0, feed_spike_pct / 100.0)

    items = []
    base_basket_rm = 0.0
    shock_basket_rm = 0.0
    base_core_bill_m = 0.0
    shock_core_bill_m = 0.0

    for r in base_rows:
        ban_add = 0.0
        if export_ban_active and r["commodity"] in ("Rice (Beras)", "Red Onion (Bawang)"):
            ban_add = 0.24

        pct_jump = (
            r["elnino_beta"] * 0.34 * elnino_severity
            + r["flood_beta"] * 0.38 * flood_severity
            + r["fx_beta"] * 0.90 * fx_shock
            + r["feed_beta"] * 0.55 * feed_shock
            + ban_add
        )
        pct_jump = max(-0.12, pct_jump)
        new_price = r["retail_price_rm"] * (1.0 + pct_jump)
        new_bill_m = r["import_bill_rm_m"] * (1.0 + max(0.0, pct_jump * 0.85))
        new_ssr = max(0.0, r["ssr_pct"] * (1.0 - 0.14 * elnino_severity * r["elnino_beta"] - 0.18 * flood_severity * r["flood_beta"]))

        base_core_bill_m += r["import_bill_rm_m"]
        shock_core_bill_m += new_bill_m

        qty = MONTHLY_BASKET_QTY.get(r["commodity"], 0.0)
        base_basket_rm += qty * r["retail_price_rm"]
        shock_basket_rm += qty * new_price

        items.append(
            {
                "commodity": r["commodity"],
                "category": r["category"],
                "base_price_rm": round(r["retail_price_rm"], 2),
                "shock_price_rm": round(new_price, 2),
                "price_change_pct": round(pct_jump * 100.0, 1),
                "base_ssr_pct": r["ssr_pct"],
                "shock_ssr_pct": round(new_ssr, 1),
                "import_bill_rm_m": round(new_bill_m, 1),
            }
        )

    base_nat_bn = (base_core_bill_m * NATIONAL_BILL_SCALE) / 1000.0
    shock_nat_bn = (shock_core_bill_m * NATIONAL_BILL_SCALE) / 1000.0
    basket_delta_pct = ((shock_basket_rm - base_basket_rm) / max(1.0, base_basket_rm)) * 100.0

    return {
        "year": year,
        "base_national_bill_rm_bn": round(base_nat_bn, 2),
        "shock_national_bill_rm_bn": round(shock_nat_bn, 2),
        "extra_bill_rm_bn": round(shock_nat_bn - base_nat_bn, 2),
        "base_basket_rm": round(base_basket_rm, 2),
        "shock_basket_rm": round(shock_basket_rm, 2),
        "basket_delta_rm": round(shock_basket_rm - base_basket_rm, 2),
        "basket_delta_pct": round(basket_delta_pct, 2),
        "items": items,
    }


def monte_carlo_grocery_var(
    elnino_mean: float = 0.4,
    flood_mean: float = 0.3,
    usd_myr_mean: float = 4.55,
    n_runs: int = 1000,
    seed: Optional[int] = 42,
) -> Dict[str, float]:
    """Run Monte Carlo stochastic climate + FX shocks to estimate 95% Grocery Cost VaR."""
    rng = np.random.default_rng(seed)
    base_rows = [r for r in load_food_data() if r["year"] == 2026 and r["commodity"] in MONTHLY_BASKET_QTY]

    qtys = np.array([MONTHLY_BASKET_QTY[r["commodity"]] for r in base_rows])
    prices = np.array([r["retail_price_rm"] for r in base_rows])
    b_el = np.array([r["elnino_beta"] for r in base_rows])
    b_fl = np.array([r["flood_beta"] for r in base_rows])
    b_fx = np.array([r["fx_beta"] for r in base_rows])
    b_fd = np.array([r["feed_beta"] for r in base_rows])

    base_total = float(np.sum(qtys * prices))

    el_draws = np.clip(rng.normal(elnino_mean, 0.22, size=n_runs), 0.0, 1.2)
    fl_draws = np.clip(rng.normal(flood_mean, 0.22, size=n_runs), 0.0, 1.2)
    fx_draws = (np.clip(rng.normal(usd_myr_mean, 0.16, size=n_runs), 4.0, 5.2) - 4.42) / 4.42
    fd_draws = np.clip(rng.normal(0.12, 0.10, size=n_runs), 0.0, 0.6)

    # Vectorized (n_runs, n_items) shock matrix
    jumps = (
        el_draws[:, None] * (0.34 * b_el[None, :])
        + fl_draws[:, None] * (0.38 * b_fl[None, :])
        + fx_draws[:, None] * (0.90 * b_fx[None, :])
        + fd_draws[:, None] * (0.55 * b_fd[None, :])
    )
    totals = np.sum((qtys * prices)[None, :] * (1.0 + np.maximum(-0.10, jumps)), axis=1)

    return {
        "base_basket_rm": round(base_total, 2),
        "mean_basket_rm": round(float(np.mean(totals)), 2),
        "p50_basket_rm": round(float(np.percentile(totals, 50)), 2),
        "p95_var_rm": round(float(np.percentile(totals, 95)), 2),
        "max_stress_rm": round(float(np.max(totals)), 2),
    }
