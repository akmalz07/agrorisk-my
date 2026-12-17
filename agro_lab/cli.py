"""CLI Executive Report for AgroRisk MY (`python -m agro_lab.cli`)."""

from __future__ import annotations

from .model import build_sqlite_db, monte_carlo_grocery_var, run_sql_query, simulate_supply_shock


def run_demo() -> None:
    print("=" * 72)
    print("  AGRORISK MY — Malaysia Food Security, SSR & Supply Shock Analytics")
    print("=" * 72)

    conn = build_sqlite_db()
    q = run_sql_query(
        """
        SELECT commodity, ssr_pct, import_bill_rm_m, top_supplier
        FROM malaysia_food_security WHERE year = 2026 ORDER BY ssr_pct ASC LIMIT 5
        """,
        conn,
    )
    print("\n[1] Top-5 Most Import-Dependent Malaysian Food Items (2026)")
    for r in q["rows"]:
        print(
            f"    {r['commodity']:22s} | SSR = {r['ssr_pct']:5.1f}% | "
            f"Import = RM {r['import_bill_rm_m']:6.0f}M | {r['top_supplier']}"
        )

    shock = simulate_supply_shock(
        year=2026,
        elnino_severity=0.75,
        flood_severity=0.60,
        usd_myr=4.75,
        feed_spike_pct=25.0,
        export_ban_active=True,
    )
    print("\n[2] Compound Shock (Severe El Nino + Monsoon Flood + MYR 4.75 + Export Ban)")
    print(
        f"    Est. National Food Import Bill : RM {shock['base_national_bill_rm_bn']}B -> "
        f"RM {shock['shock_national_bill_rm_bn']}B (+RM {shock['extra_bill_rm_bn']}B)"
    )
    print(
        f"    Monthly Family-of-4 Basket     : RM {shock['base_basket_rm']} -> "
        f"RM {shock['shock_basket_rm']} (+{shock['basket_delta_pct']}%)"
    )

    mc = monte_carlo_grocery_var(elnino_mean=0.5, flood_mean=0.4, usd_myr_mean=4.65, n_runs=1000)
    print("\n[3] 1,000-Run Monte Carlo Grocery Cost Risk (Family of 4 / month)")
    print(
        f"    Base: RM {mc['base_basket_rm']} | Expected: RM {mc['mean_basket_rm']} | "
        f"95% Tail VaR: RM {mc['p95_var_rm']}"
    )
    print("\nLaunch the interactive BI Studio with: python app.py\n")


if __name__ == "__main__":
    run_demo()
