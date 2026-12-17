/**
 * Tab 1: National Food Security, SSR % Bar Chart, Import Bill Breakdown & CSV Export.
 */

import { FOOD_DATA, MONTHLY_BASKET_QTY, NATIONAL_BILL_SCALE, securityTier } from "./dataset.js";

export function initSSROverviewTab() {
  const yearSel = document.getElementById("ssr-year");
  const catSel = document.getElementById("ssr-cat");

  const kpiNatBill = document.getElementById("kpi-nat-bill");
  const kpiCoreBill = document.getElementById("kpi-core-bill");
  const kpiRiceSsr = document.getElementById("kpi-rice-ssr");
  const kpiCrit = document.getElementById("kpi-crit-count");
  const kpiBasket = document.getElementById("kpi-basket-base");
  const kpiTopImp = document.getElementById("kpi-top-imp");
  const kpiTopImpVal = document.getElementById("kpi-top-imp-val");

  const ssrCanvas = document.getElementById("ssr-bar-canvas");
  const impCanvas = document.getElementById("import-bar-canvas");
  const tbody = document.getElementById("ssr-tbody");

  let filtered = [];

  function drawSSRChart(rows) {
    const ctx = ssrCanvas.getContext("2d");
    const w = ssrCanvas.width;
    const h = ssrCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const sorted = [...rows].sort((a, b) => a.ssr_pct - b.ssr_pct);
    const padL = 148, padR = 64, padT = 16, padB = 18;
    const pw = w - padL - padR;
    const rowH = (h - padT - padB) / Math.max(1, sorted.length);
    const barH = Math.max(11, Math.min(20, rowH * 0.64));
    const maxCap = 120;

    // 100% Self-Sufficiency reference line
    const x100 = padL + (100 / maxCap) * pw;
    ctx.strokeStyle = "rgba(52, 211, 153, 0.7)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x100, padT); ctx.lineTo(x100, h - padB); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#6ee7b7";
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("100% SSR", x100, padT - 4);

    sorted.forEach((r, idx) => {
      const y = padT + idx * rowH + (rowH - barH) / 2;
      const capped = Math.min(maxCap, r.ssr_pct);
      const bw = Math.max(3, (capped / maxCap) * pw);
      const tier = securityTier(r.ssr_pct);

      ctx.fillStyle = "#d4ece1";
      ctx.font = '600 11px "Inter", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(r.commodity, padL - 10, y + barH / 2);

      ctx.fillStyle = tier.color;
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.roundRect(padL, y, bw, barH, 4);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#eefbf4";
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText(`${r.ssr_pct.toFixed(1)}%`, padL + bw + 7, y + barH / 2);
    });
  }

  function drawImportChart(rows) {
    const ctx = impCanvas.getContext("2d");
    const w = impCanvas.width;
    const h = impCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const sorted = [...rows].sort((a, b) => b.import_bill_rm_m - a.import_bill_rm_m);
    const maxV = Math.max(100, ...sorted.map((r) => r.import_bill_rm_m)) * 1.15;
    const padL = 148, padR = 72, padT = 16, padB = 18;
    const pw = w - padL - padR;
    const rowH = (h - padT - padB) / Math.max(1, sorted.length);
    const barH = Math.max(11, Math.min(20, rowH * 0.64));

    sorted.forEach((r, idx) => {
      const y = padT + idx * rowH + (rowH - barH) / 2;
      const bw = Math.max(4, (r.import_bill_rm_m / maxV) * pw);

      ctx.fillStyle = "#d4ece1";
      ctx.font = '600 11px "Inter", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(r.commodity, padL - 10, y + barH / 2);

      ctx.fillStyle = r.import_bill_rm_m > 3500 ? "#fb7185" : r.import_bill_rm_m > 1800 ? "#f59e0b" : "#38bdf8";
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(padL, y, bw, barH, 4);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#eefbf4";
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      const lbl = r.import_bill_rm_m >= 1000 ? `RM ${(r.import_bill_rm_m / 1000).toFixed(2)}B` : `RM ${r.import_bill_rm_m}M`;
      ctx.fillText(lbl, padL + bw + 7, y + barH / 2);
    });
  }

  function render() {
    const year = parseInt(yearSel.value, 10);
    const cat = catSel.value;
    const allYear = FOOD_DATA.filter((r) => r.year === year);
    filtered = allYear.filter((r) => cat === "ALL" || r.category === cat);

    const coreSumM = allYear.reduce((s, r) => s + r.import_bill_rm_m, 0);
    const natBn = (coreSumM * NATIONAL_BILL_SCALE) / 1000;
    const rice = allYear.find((r) => r.commodity === "Rice (Beras)");
    const critCount = allYear.filter((r) => r.ssr_pct < 20).length;
    const basket = allYear.reduce((s, r) => s + (MONTHLY_BASKET_QTY[r.commodity] || 0) * r.retail_price_rm, 0);
    const topImp = [...allYear].sort((a, b) => b.import_bill_rm_m - a.import_bill_rm_m)[0];

    kpiNatBill.textContent = `RM ${natBn.toFixed(1)}B`;
    kpiCoreBill.textContent = `Core 12: RM ${(coreSumM / 1000).toFixed(2)}B`;
    kpiRiceSsr.textContent = `${rice.ssr_pct.toFixed(1)}%`;
    kpiCrit.textContent = `${critCount} / ${allYear.length}`;
    kpiBasket.textContent = `RM ${Math.round(basket)}`;
    kpiTopImp.textContent = topImp.commodity.split(" (")[0];
    kpiTopImpVal.textContent = `RM ${(topImp.import_bill_rm_m / 1000).toFixed(2)}B (${topImp.ssr_pct}% SSR)`;

    drawSSRChart(filtered);
    drawImportChart(filtered);

    tbody.innerHTML = "";
    [...filtered]
      .sort((a, b) => a.ssr_pct - b.ssr_pct)
      .forEach((r) => {
        const tier = securityTier(r.ssr_pct);
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><strong>${r.commodity}</strong></td>
          <td class="muted">${r.category}</td>
          <td>${r.production_kt.toLocaleString()}</td>
          <td>${r.import_kt.toLocaleString()}</td>
          <td><strong>${r.ssr_pct.toFixed(1)}%</strong></td>
          <td>RM ${r.import_bill_rm_m.toLocaleString()}M</td>
          <td>RM ${r.retail_price_rm.toFixed(2)}/${r.unit}</td>
          <td class="muted">${r.top_supplier}</td>
          <td><span class="badge ${tier.badge}">${tier.label}</span></td>
        `;
        tbody.appendChild(tr);
      });
  }

  document.getElementById("btn-export-food-csv").addEventListener("click", () => {
    const cols = ["commodity", "category", "year", "production_kt", "import_kt", "ssr_pct", "import_bill_rm_m", "retail_price_rm", "top_supplier"];
    const csv = [cols.join(","), ...filtered.map((r) => cols.map((c) => r[c]).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `agrorisk_malaysia_${yearSel.value}.csv`;
    a.click();
  });

  yearSel.addEventListener("change", render);
  catSel.addEventListener("change", render);
  render();
}
