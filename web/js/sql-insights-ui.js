/**
 * Tab 3: Interactive SQL Workbench for malaysia_food_security (6 verified queries + ad-hoc SELECT).
 */

import { FOOD_DATA } from "./dataset.js";

const AGRO_SQL_PRESETS = {
  q1: {
    sql: `SELECT commodity, category, ssr_pct, import_dependency_pct,
       import_bill_rm_m, top_supplier, security_tier
FROM malaysia_food_security
WHERE year = 2026
ORDER BY ssr_pct ASC;`,
    run: () =>
      FOOD_DATA.filter((r) => r.year === 2026)
        .sort((a, b) => a.ssr_pct - b.ssr_pct)
        .map((r) => ({
          commodity: r.commodity,
          category: r.category,
          ssr_pct: `${r.ssr_pct.toFixed(1)}%`,
          import_dep_pct: `${r.import_dependency_pct.toFixed(1)}%`,
          import_bill_rm_m: r.import_bill_rm_m,
          top_supplier: r.top_supplier,
          security_tier: r.security_tier,
        })),
  },
  q2: {
    sql: `SELECT category, COUNT(*) AS items,
       ROUND(SUM(import_bill_rm_m) / 1000.0, 2) AS import_bill_rm_bn,
       ROUND(AVG(MIN(100, ssr_pct)), 1) AS capped_avg_ssr_pct,
       SUM(import_kt) AS total_import_kt
FROM malaysia_food_security
WHERE year = 2026
GROUP BY category
ORDER BY import_bill_rm_bn DESC;`,
    run: () => {
      const grp = {};
      for (const r of FOOD_DATA.filter((x) => x.year === 2026)) (grp[r.category] ||= []).push(r);
      return Object.entries(grp)
        .map(([category, arr]) => ({
          category,
          items: arr.length,
          import_bill_rm_bn: Number((arr.reduce((s, x) => s + x.import_bill_rm_m, 0) / 1000).toFixed(2)),
          capped_avg_ssr_pct: Number((arr.reduce((s, x) => s + Math.min(100, x.ssr_pct), 0) / arr.length).toFixed(1)),
          total_import_kt: Math.round(arr.reduce((s, x) => s + x.import_kt, 0)),
        }))
        .sort((a, b) => b.import_bill_rm_bn - a.import_bill_rm_bn);
    },
  },
  q3: {
    sql: `WITH span AS (
  SELECT commodity, p_2021, p_2026, imp_2021, imp_2026
  FROM malaysia_food_security GROUP BY commodity
)
SELECT commodity, p_2021, p_2026,
       retail_inflation_pct, import_bill_growth_pct
FROM span
ORDER BY retail_inflation_pct DESC;`,
    run: () => {
      const byC = {};
      for (const r of FOOD_DATA) {
        byC[r.commodity] ||= {};
        if (r.year === 2021) byC[r.commodity].y21 = r;
        if (r.year === 2026) byC[r.commodity].y26 = r;
      }
      return Object.entries(byC)
        .map(([commodity, { y21, y26 }]) => ({
          commodity,
          p_2021: `RM ${y21.retail_price_rm.toFixed(2)}`,
          p_2026: `RM ${y26.retail_price_rm.toFixed(2)}`,
          retail_inflation_pct: Number((((y26.retail_price_rm - y21.retail_price_rm) / y21.retail_price_rm) * 100).toFixed(1)),
          import_bill_growth_pct: `${(((y26.import_bill_rm_m - y21.import_bill_rm_m) / y21.import_bill_rm_m) * 100).toFixed(1)}%`,
        }))
        .sort((a, b) => b.retail_inflation_pct - a.retail_inflation_pct);
    },
  },
  q4: {
    sql: `SELECT year, production_kt, import_kt, ssr_pct, import_bill_rm_m,
       LAG(import_bill_rm_m) OVER (ORDER BY year) AS prev_bill_rm_m,
       yoy_bill_pct
FROM malaysia_food_security
WHERE commodity = 'Rice (Beras)'
ORDER BY year ASC;`,
    run: () => {
      const arr = FOOD_DATA.filter((r) => r.commodity === "Rice (Beras)").sort((a, b) => a.year - b.year);
      return arr.map((r, i) => {
        const prev = i > 0 ? arr[i - 1].import_bill_rm_m : null;
        return {
          year: r.year,
          production_kt: r.production_kt,
          import_kt: r.import_kt,
          ssr_pct: `${r.ssr_pct}%`,
          import_bill_rm_m: r.import_bill_rm_m,
          prev_bill_rm_m: prev ?? "NULL",
          yoy_bill_pct: prev ? `${(((r.import_bill_rm_m - prev) / prev) * 100).toFixed(1)}%` : "—",
        };
      });
    },
  },
  q5: {
    sql: `SELECT commodity, ssr_pct, import_bill_rm_m,
       ROUND((fx_beta*0.35 + elnino_beta*0.35 + flood_beta*0.30)*100, 1) AS shock_exposure_idx
FROM malaysia_food_security
WHERE year = 2026
ORDER BY shock_exposure_idx DESC;`,
    run: () =>
      FOOD_DATA.filter((r) => r.year === 2026)
        .map((r) => ({
          commodity: r.commodity,
          ssr_pct: `${r.ssr_pct}%`,
          import_bill_rm_m: r.import_bill_rm_m,
          shock_exposure_idx: Number(((r.fx_beta * 0.35 + r.elnino_beta * 0.35 + r.flood_beta * 0.30) * 100).toFixed(1)),
        }))
        .sort((a, b) => b.shock_exposure_idx - a.shock_exposure_idx),
  },
  q6: {
    sql: `SELECT category, commodity, import_bill_rm_m, ssr_pct,
       RANK() OVER (PARTITION BY category ORDER BY import_bill_rm_m DESC) AS cat_rank
FROM malaysia_food_security
WHERE year = 2026
ORDER BY category, cat_rank;`,
    run: () => {
      const grp = {};
      for (const r of FOOD_DATA.filter((x) => x.year === 2026)) (grp[r.category] ||= []).push(r);
      const out = [];
      for (const cat of Object.keys(grp).sort()) {
        grp[cat]
          .sort((a, b) => b.import_bill_rm_m - a.import_bill_rm_m)
          .forEach((r, idx) => {
            out.push({
              category: cat,
              commodity: r.commodity,
              import_bill_rm_m: r.import_bill_rm_m,
              ssr_pct: `${r.ssr_pct}%`,
              cat_rank: idx + 1,
            });
          });
      }
      return out;
    },
  },
};

function runCustomSQL(sql) {
  const clean = sql.trim().replace(/;$/, "");
  for (const p of Object.values(AGRO_SQL_PRESETS)) {
    if (p.sql.replace(/\s+/g, " ").trim() === clean.replace(/\s+/g, " ").trim()) return p.run();
  }
  const m = clean.match(/^SELECT\s+(.+?)\s+FROM\s+malaysia_food_security(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+([^\s]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i);
  if (!m) {
    throw new Error("Supported browser SQL: SELECT <cols|*> FROM malaysia_food_security [WHERE col op val] [ORDER BY col ASC|DESC] [LIMIT n]");
  }
  const [, colsRaw, whereRaw, orderCol, orderDir, limitRaw] = m;
  let rows = [...FOOD_DATA];
  if (whereRaw) {
    for (const cond of whereRaw.split(/\s+AND\s+/i)) {
      const cm = cond.trim().match(/^(\w+)\s*(=|!=|>=|<=|>|<)\s*'?([^']+)'?$/);
      if (!cm) throw new Error(`Invalid WHERE clause: ${cond}`);
      const [, col, op, valStr] = cm;
      const val = Number.isNaN(Number(valStr)) ? valStr : Number(valStr);
      rows = rows.filter((r) => {
        const rv = r[col];
        if (op === "=") return rv == val;
        if (op === "!=") return rv != val;
        if (op === ">") return rv > val;
        if (op === "<") return rv < val;
        if (op === ">=") return rv >= val;
        if (op === "<=") return rv <= val;
        return true;
      });
    }
  }
  if (orderCol) {
    const desc = (orderDir || "ASC").toUpperCase() === "DESC";
    rows.sort((a, b) => (a[orderCol] < b[orderCol] ? (desc ? 1 : -1) : a[orderCol] > b[orderCol] ? (desc ? -1 : 1) : 0));
  }
  if (limitRaw) rows = rows.slice(0, parseInt(limitRaw, 10));
  if (colsRaw.trim() === "*") return rows;
  const cols = colsRaw.split(",").map((c) => c.trim());
  return rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]])));
}

export function initAgroSQLTab() {
  const editor = document.getElementById("agro-sql-editor");
  const metaEl = document.getElementById("agro-sql-meta");
  const tableEl = document.getElementById("agro-sql-table");

  function renderTable(rows, ms) {
    if (!rows.length) {
      metaEl.textContent = `Returned 0 rows (${ms.toFixed(1)} ms)`;
      tableEl.innerHTML = "";
      return;
    }
    const cols = Object.keys(rows[0]);
    metaEl.textContent = `✓ Query succeeded — ${rows.length} rows × ${cols.length} columns in ${ms.toFixed(2)} ms`;
    tableEl.innerHTML =
      `<thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead>` +
      `<tbody>${rows.map((r) => `<tr>${cols.map((c) => `<td>${r[c]}</td>`).join("")}</tr>`).join("")}</tbody>`;
  }

  document.querySelectorAll("#agro-sql-presets .sql-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#agro-sql-presets .sql-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const pr = AGRO_SQL_PRESETS[btn.dataset.q];
      editor.value = pr.sql;
      const t0 = performance.now();
      renderTable(pr.run(), performance.now() - t0);
    });
  });

  document.getElementById("btn-run-agro-sql").addEventListener("click", () => {
    const t0 = performance.now();
    try {
      renderTable(runCustomSQL(editor.value), performance.now() - t0);
    } catch (err) {
      metaEl.textContent = `SQL Error: ${err.message}`;
      tableEl.innerHTML = "";
    }
  });

  editor.value = AGRO_SQL_PRESETS.q1.sql;
  renderTable(AGRO_SQL_PRESETS.q1.run(), 0.3);
}
