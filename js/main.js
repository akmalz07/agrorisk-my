/**
 * AgroRisk MY main entry point.
 */

import { initSSROverviewTab } from "./ssr-overview-ui.js";
import { initShockSimTab } from "./shock-sim-ui.js";
import { initAgroSQLTab } from "./sql-insights-ui.js";

function activateTab(tabId) {
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    const isTarget = btn.dataset.tab === tabId;
    btn.classList.toggle("active", isTarget);
    btn.setAttribute("aria-selected", String(isTarget));
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabId}`);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initSSROverviewTab();
  initShockSimTab();
  initAgroSQLTab();

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });
});
