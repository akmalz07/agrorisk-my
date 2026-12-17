/**
 * Tab 2: El Nino, Monsoon Flood, USD/MYR & Export Ban Shock Stress-Tester
 * + Live 1,000-Run Monte Carlo Grocery Cost Distribution (95% Tail VaR).
 */

import { MONTHLY_BASKET_QTY, runMonteCarlo, runShockModel } from "./dataset.js";

const SHOCK_PRESETS = {
  normal: { el: 0, fl: 0, fx: 4.42, fd: 0, ban: false },
  elnino: { el: 85, fl: 10, fx: 4.58, fd: 20, ban: false },
  monsoon: { el: 10, fl: 90, fx: 4.52, fd: 10, ban: false },
  compound: { el: 75, fl: 60, fx: 4.78, fd: 25, ban: true },
};

export function initShockSimTab() {
  const presetSel = document.getElementById("shock-preset");
  const elSlider = document.getElementById("sh-el");
  const flSlider = document.getElementById("sh-fl");
  const fxSlider = document.getElementById("sh-fx");
  const fdSlider = document.getElementById("sh-fd");
  const banChk = document.getElementById("sh-ban");

  const elVal = document.getElementById("sh-el-val");
  const flVal = document.getElementById("sh-fl-val");
  const fxVal = document.getElementById("sh-fx-val");
  const fdVal = document.getElementById("sh-fd-val");

  const kpiBill = document.getElementById("sh-kpi-bill");
  const kpiBillAdd = document.getElementById("sh-kpi-bill-add");
  const kpiBasket = document.getElementById("sh-kpi-basket");
  const kpiBasketPct = document.getElementById("sh-kpi-basket-pct");
  const kpiAnnual = document.getElementById("sh-kpi-annual");
  const kpiMcMean = document.getElementById("sh-kpi-mc-mean");
  const kpiMcVar = document.getElementById("sh-kpi-mc-var");
  const mcBadge = document.getElementById("mc-var-badge");

  const priceCanvas = document.getElementById("shock-price-canvas");
  const mcCanvas = document.getElementById("shock-mc-canvas");

  function drawPriceImpacts(items) {
    const ctx = priceCanvas.getContext("2d");
    const w = priceCanvas.width;
    const h = priceCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const kitchen = items.filter((r) => MONTHLY_BASKET_QTY[r.commodity]).sort((a, b) => b.price_change_pct - a.price_change_pct);
    const maxPct = Math.max(15, ...kitchen.map((r) => Math.abs(r.price_change_pct))) * 1.18;
    const padL = 148, padR = 122, padT = 16, padB = 16;
    const pw = w - padL - padR;
    const rowH = (h - padT - padB) / kitchen.length;
    const barH = Math.max(11, Math.min(19, rowH * 0.62));

    kitchen.forEach((r, idx) => {
      const y = padT + idx * rowH + (rowH - barH) / 2;
      const pct = r.price_change_pct;
      const bw = Math.max(3, (Math.abs(pct) / maxPct) * pw);

      ctx.fillStyle = "#d4ece1";
      ctx.font = '600 10.5px "Inter", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(r.commodity, padL - 10, y + barH / 2);

      ctx.fillStyle = pct > 25 ? "#fb7185" : pct > 12 ? "#f59e0b" : pct >= 0 ? "#38bdf8" : "#34d399";
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.roundRect(padL, y, bw, barH, 4);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#eefbf4";
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText(
        `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% (RM ${r.shock_price_rm.toFixed(2)})`,
        padL + bw + 7,
        y + barH / 2
      );
    });
  }

  function drawMonteCarlo(mc, baseBasket) {
    const ctx = mcCanvas.getContext("2d");
    const w = mcCanvas.width;
    const h = mcCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const bins = 28;
    const lo = Math.min(baseBasket - 15, mc.min - 5);
    const hi = Math.max(mc.max + 10, lo + 60);
    const step = (hi - lo) / bins;
    const hist = new Array(bins).fill(0);

    for (let i = 0; i < mc.samples.length; i++) {
      const b = Math.min(bins - 1, Math.max(0, Math.floor((mc.samples[i] - lo) / step)));
      hist[b]++;
    }
    const maxCnt = Math.max(1, ...hist);

    const padL = 44, padR = 18, padT = 26, padB = 38;
    const pw = w - padL - padR, ph = h - padT - padB;
    const toX = (val) => padL + ((val - lo) / (hi - lo)) * pw;

    // Bars
    const bw = pw / bins;
    for (let b = 0; b < bins; b++) {
      const valMid = lo + (b + 0.5) * step;
      const bh = (hist[b] / maxCnt) * ph;
      const x = padL + b * bw;
      const y = padT + ph - bh;
      ctx.fillStyle = valMid >= mc.p95 ? "rgba(251, 113, 133, 0.82)" : "rgba(52, 211, 153, 0.52)";
      ctx.fillRect(x + 1, y, Math.max(2, bw - 2), bh);
    }

    // X axis labels
    ctx.fillStyle = "#8fb2a3";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    for (let g = 0; g <= 4; g++) {
      const v = lo + (g / 4) * (hi - lo);
      ctx.fillText(`RM${Math.round(v)}`, toX(v), h - 12);
    }

    const drawMarker = (val, label, color, topOffset) => {
      const x = toX(val);
      ctx.strokeStyle = color;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = x > w - 110 ? "right" : "left";
      ctx.fillText(label, x + (x > w - 110 ? -5 : 5), padT + topOffset);
    };

    drawMarker(baseBasket, `Base RM${Math.round(baseBasket)}`, "#38bdf8", 12);
    drawMarker(mc.mean, `Mean RM${Math.round(mc.mean)}`, "#f59e0b", 28);
    drawMarker(mc.p95, `95% VaR RM${Math.round(mc.p95)}`, "#fb7185", 44);
  }

  function recompute() {
    const el = parseInt(elSlider.value, 10) / 100;
    const fl = parseInt(flSlider.value, 10) / 100;
    const fx = parseFloat(fxSlider.value);
    const fd = parseInt(fdSlider.value, 10);
    const ban = banChk.checked;

    elVal.textContent = `${elSlider.value}%`;
    flVal.textContent = `${flSlider.value}%`;
    fxVal.textContent = `RM ${fx.toFixed(2)}`;
    fdVal.textContent = `+${fd}%`;

    const res = runShockModel({ elnino: el, flood: fl, usdMyr: fx, feedPct: fd, exportBan: ban });
    const mc = runMonteCarlo({ elnino: el, flood: fl, usdMyr: fx, feedPct: fd, exportBan: ban, nRuns: 1000 });

    kpiBill.textContent = `RM ${res.shockNatBn.toFixed(1)}B`;
    kpiBillAdd.textContent = `${res.extraBn >= 0 ? "+" : ""}RM ${res.extraBn.toFixed(1)}B vs baseline`;
    kpiBasket.textContent = `RM ${Math.round(res.shockBasket)}`;
    kpiBasketPct.textContent = `${res.basketDeltaPct >= 0 ? "+" : ""}${res.basketDeltaPct.toFixed(1)}% vs RM ${Math.round(res.baseBasket)}`;
    const ann = Math.round(res.basketDeltaRm * 12);
    kpiAnnual.textContent = `${ann >= 0 ? "+" : ""}RM ${ann.toLocaleString()}`;
    kpiMcMean.textContent = `RM ${Math.round(mc.mean)}`;
    kpiMcVar.textContent = `RM ${Math.round(mc.p95)}`;
    mcBadge.textContent = `95% Tail VaR: RM ${Math.round(mc.p95)}/mo`;

    drawPriceImpacts(res.items);
    drawMonteCarlo(mc, res.baseBasket);
  }

  presetSel.addEventListener("change", () => {
    const p = SHOCK_PRESETS[presetSel.value];
    if (!p) return;
    elSlider.value = String(p.el);
    flSlider.value = String(p.fl);
    fxSlider.value = String(p.fx);
    fdSlider.value = String(p.fd);
    banChk.checked = p.ban;
    recompute();
  });

  [elSlider, flSlider, fxSlider, fdSlider, banChk].forEach((el) => {
    el.addEventListener("input", recompute);
    el.addEventListener("change", recompute);
  });
  document.getElementById("btn-rerun-mc").addEventListener("click", recompute);

  recompute();
}
