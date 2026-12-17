# AgroRisk MY — Malaysia Food Security, SSR & Supply Shock Analytics

An end-to-end **Data Analytics & Risk Modeling Case Study** examining Malaysia's **~RM 80B annual food import bill**, **Self-Sufficiency Ratios (SSR)** across 12 core agricultural commodities (2021–2026), and **El Niño / Monsoon Flood / Ringgit FX / Export-Ban supply shocks** using **SQL (SQLite)**, **Python/NumPy**, **1,000-run Monte Carlo Value-at-Risk (VaR)**, and an **Interactive Executive BI Dashboard**.

## Key Analytical Findings
1. **The Hidden Poultry Risk (RM 8.18B Feed Corn)**: Although Malaysia enjoys **95.1% Chicken SSR** and **111% Egg SSR**, **98.9% of animal feed corn is imported** from Argentina & Brazil — making poultry prices highly exposed to USD/MYR and global grain shocks.
2. **Structural Deficits in Core Staples**: **Rice (58.6% SSR)**, **Beef (17.3% SSR)**, **Red Chili (32.1% SSR)**, and **Red Onions (2.5% SSR)** account for the sharpest retail price spikes during El Niño droughts, Kedah/Kelantan monsoon floods, and international export bans.
3. **Compound Stress Impact**: A simultaneous El Niño + Monsoon Flood + MYR 4.78 + Export Ban scenario lifts Malaysia's estimated food import bill by **+RM 19.6B** and increases a typical Malaysian family-of-4 monthly kitchen basket by **+24.4%** (**95% Monte Carlo Tail VaR ≈ RM 790/mo**).

## Project Stack
- **Data**: `data/malaysia_food_security.csv` (`72 rows`, 12 commodities × 6 years, 0 nulls)
- **SQL**: `sql/food_security_queries.sql` — 6 verified queries (CTEs, `LAG()` & `RANK()` Window Functions, `GROUP BY`, `CASE WHEN` security tiers)
- **Python / NumPy**: `agro_lab/model.py` & `agro_lab/cli.py`
- **Interactive BI Studio**: `web/` — National SSR Overview, El Niño/Flood Stress-Tester, 1,000-Run Monte Carlo VaR Histogram, Interactive SQL Workbench & CSV Export

## Quickstart
```bash
# Launch interactive BI Dashboard (http://127.0.0.1:8085)
python app.py

# Run terminal Executive Food Security Report
python -m agro_lab.cli

# Run SQLite, Monte Carlo & Server tests
python -m unittest discover -s tests -v
```
