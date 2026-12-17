-- AgroRisk MY: Production SQL Food Security Queries (SQLite / PostgreSQL compatible)
-- Table: malaysia_food_security (12 commodities x 6 years, 2021-2026)

-- Q1: Critical Food Security Vulnerability Ranking (2026) — Lowest SSR & Highest Import Dependency
SELECT
    commodity,
    category,
    ssr_pct,
    ROUND(MAX(0.0, 100.0 - ssr_pct), 1) AS import_dependency_pct,
    import_bill_rm_m,
    top_supplier,
    CASE
        WHEN ssr_pct >= 90.0 THEN 'Secure'
        WHEN ssr_pct >= 50.0 THEN 'Moderate Deficit'
        WHEN ssr_pct >= 20.0 THEN 'High Deficit'
        ELSE 'Critical Import Dependence'
    END AS security_tier
FROM malaysia_food_security
WHERE year = 2026
ORDER BY ssr_pct ASC;

-- Q2: Annual Import Bill Breakdown by Food Category (2026)
SELECT
    category,
    COUNT(*) AS items,
    ROUND(SUM(import_bill_rm_m) / 1000.0, 2) AS import_bill_rm_bn,
    ROUND(AVG(MIN(100.0, ssr_pct)), 1) AS capped_avg_ssr_pct,
    ROUND(SUM(import_kt), 0) AS total_import_kt
FROM malaysia_food_security
WHERE year = 2026
GROUP BY category
ORDER BY import_bill_rm_bn DESC;

-- Q3: 5-Year Retail Food Inflation & Import Bill Surge (2021 to 2026) using CTE
WITH span AS (
    SELECT
        commodity,
        MAX(CASE WHEN year = 2021 THEN retail_price_rm END) AS p_2021,
        MAX(CASE WHEN year = 2026 THEN retail_price_rm END) AS p_2026,
        MAX(CASE WHEN year = 2021 THEN import_bill_rm_m END) AS imp_2021,
        MAX(CASE WHEN year = 2026 THEN import_bill_rm_m END) AS imp_2026
    FROM malaysia_food_security
    GROUP BY commodity
)
SELECT
    commodity,
    p_2021,
    p_2026,
    ROUND((p_2026 - p_2021) * 100.0 / p_2021, 1) AS retail_inflation_pct,
    ROUND((imp_2026 - imp_2021) * 100.0 / imp_2021, 1) AS import_bill_growth_pct
FROM span
ORDER BY retail_inflation_pct DESC;

-- Q4: Malaysia Rice (Beras) SSR & Import Bill Trend with YoY Change (LAG Window)
SELECT
    year,
    production_kt,
    import_kt,
    ssr_pct,
    import_bill_rm_m,
    LAG(import_bill_rm_m) OVER (ORDER BY year) AS prev_bill_rm_m,
    ROUND(
        (import_bill_rm_m - LAG(import_bill_rm_m) OVER (ORDER BY year)) * 100.0
        / LAG(import_bill_rm_m) OVER (ORDER BY year),
        1
    ) AS yoy_bill_pct
FROM malaysia_food_security
WHERE commodity = 'Rice (Beras)'
ORDER BY year;

-- Q5: Climate & FX High-Exposure Commodities (2026 Composite Risk Score)
SELECT
    commodity,
    ssr_pct,
    import_bill_rm_m,
    ROUND((fx_beta * 0.35 + elnino_beta * 0.35 + flood_beta * 0.30) * 100.0, 1) AS shock_exposure_idx
FROM malaysia_food_security
WHERE year = 2026
ORDER BY shock_exposure_idx DESC;

-- Q6: Top Import Cost Driver Within Each Category (RANK Window Function)
SELECT
    category,
    commodity,
    import_bill_rm_m,
    ssr_pct,
    RANK() OVER (PARTITION BY category ORDER BY import_bill_rm_m DESC) AS cat_rank
FROM malaysia_food_security
WHERE year = 2026
ORDER BY category, cat_rank;
