/**
 * Malaysia 12-Commodity x 6-Year (2021-2026) Food Security Panel + Shock & Monte Carlo Engine.
 * Mirrors data/malaysia_food_security.csv & agro_lab/model.py.
 */

const RAW_CSV = `commodity,category,year,production_kt,import_kt,ssr_pct,import_bill_rm_m,retail_price_rm,unit,fx_beta,elnino_beta,flood_beta,feed_beta,top_supplier
Rice (Beras),Staples,2021,1640,980,62.6,2380,2.60,kg,0.55,0.45,0.50,0.00,Vietnam & India
Rice (Beras),Staples,2022,1610,1040,60.8,2690,2.75,kg,0.55,0.45,0.50,0.00,Vietnam & India
Rice (Beras),Staples,2023,1570,1120,58.4,3240,3.20,kg,0.55,0.45,0.50,0.00,Vietnam & India
Rice (Beras),Staples,2024,1545,1185,56.6,3680,3.55,kg,0.55,0.45,0.50,0.00,Vietnam & India
Rice (Beras),Staples,2025,1590,1170,57.6,3790,3.65,kg,0.55,0.45,0.50,0.00,Vietnam & Pakistan
Rice (Beras),Staples,2026,1635,1155,58.6,3890,3.70,kg,0.55,0.45,0.50,0.00,Vietnam & Pakistan
Chicken (Ayam),Protein,2021,1710,95,94.7,980,8.90,kg,0.45,0.20,0.15,0.65,Thailand & China
Chicken (Ayam),Protein,2022,1690,115,93.6,1180,9.40,kg,0.45,0.20,0.15,0.65,Thailand & China
Chicken (Ayam),Protein,2023,1730,105,94.3,1210,9.80,kg,0.45,0.20,0.15,0.65,Thailand & China
Chicken (Ayam),Protein,2024,1765,100,94.6,1240,10.10,kg,0.45,0.20,0.15,0.65,Thailand & China
Chicken (Ayam),Protein,2025,1800,98,94.8,1280,10.30,kg,0.45,0.20,0.15,0.65,Thailand & China
Chicken (Ayam),Protein,2026,1840,95,95.1,1310,10.40,kg,0.45,0.20,0.15,0.65,Thailand & China
Chicken Eggs (Telur),Protein,2021,810,12,110.2,110,12.60,tray,0.35,0.25,0.10,0.60,Domestic Surplus
Chicken Eggs (Telur),Protein,2022,795,18,108.5,145,13.50,tray,0.35,0.25,0.10,0.60,Domestic Surplus
Chicken Eggs (Telur),Protein,2023,805,15,109.0,140,13.80,tray,0.35,0.25,0.10,0.60,Domestic Surplus
Chicken Eggs (Telur),Protein,2024,820,14,109.6,138,14.10,tray,0.35,0.25,0.10,0.60,Domestic Surplus
Chicken Eggs (Telur),Protein,2025,835,12,110.4,135,14.20,tray,0.35,0.25,0.10,0.60,Domestic Surplus
Chicken Eggs (Telur),Protein,2026,850,12,111.0,132,14.30,tray,0.35,0.25,0.10,0.60,Domestic Surplus
Beef (Daging Lembu),Protein,2021,42,178,19.1,2680,36.00,kg,0.85,0.20,0.10,0.25,India & Australia
Beef (Daging Lembu),Protein,2022,40,185,17.8,3120,38.50,kg,0.85,0.20,0.10,0.25,India & Australia
Beef (Daging Lembu),Protein,2023,38,194,16.4,3490,40.00,kg,0.85,0.20,0.10,0.25,India & Australia
Beef (Daging Lembu),Protein,2024,39,201,16.3,3720,41.50,kg,0.85,0.20,0.10,0.25,India & Australia
Beef (Daging Lembu),Protein,2025,41,206,16.6,3910,42.50,kg,0.85,0.20,0.10,0.25,India & Australia
Beef (Daging Lembu),Protein,2026,44,210,17.3,4120,43.20,kg,0.85,0.20,0.10,0.25,India & Australia
Marine Fish (Ikan),Protein,2021,1328,158,89.4,2420,16.50,kg,0.35,0.30,0.35,0.00,Indonesia & Thailand
Marine Fish (Ikan),Protein,2022,1310,166,88.8,2610,17.40,kg,0.35,0.30,0.35,0.00,Indonesia & Thailand
Marine Fish (Ikan),Protein,2023,1335,162,89.2,2740,18.00,kg,0.35,0.30,0.35,0.00,Indonesia & Thailand
Marine Fish (Ikan),Protein,2024,1350,160,89.4,2860,18.50,kg,0.35,0.30,0.35,0.00,Indonesia & Thailand
Marine Fish (Ikan),Protein,2025,1370,158,89.7,2950,18.90,kg,0.35,0.30,0.35,0.00,Indonesia & Thailand
Marine Fish (Ikan),Protein,2026,1390,155,90.0,3040,19.20,kg,0.35,0.30,0.35,0.00,Indonesia & Thailand
Fresh Milk (Susu),Dairy,2021,46,29,61.3,1890,7.80,L,0.70,0.15,0.10,0.40,New Zealand & Australia
Fresh Milk (Susu),Dairy,2022,47,31,60.3,2140,8.20,L,0.70,0.15,0.10,0.40,New Zealand & Australia
Fresh Milk (Susu),Dairy,2023,49,32,60.5,2320,8.50,L,0.70,0.15,0.10,0.40,New Zealand & Australia
Fresh Milk (Susu),Dairy,2024,52,33,61.2,2480,8.80,L,0.70,0.15,0.10,0.40,New Zealand & Australia
Fresh Milk (Susu),Dairy,2025,55,34,61.8,2610,9.00,L,0.70,0.15,0.10,0.40,New Zealand & Australia
Fresh Milk (Susu),Dairy,2026,59,35,62.8,2740,9.20,L,0.70,0.15,0.10,0.40,New Zealand & Australia
Red Chili (Cili Merah),Vegetables,2021,29,66,30.5,410,14.50,kg,0.65,0.40,0.55,0.00,Thailand & Vietnam
Red Chili (Cili Merah),Vegetables,2022,28,69,28.9,465,16.20,kg,0.65,0.40,0.55,0.00,Thailand & Vietnam
Red Chili (Cili Merah),Vegetables,2023,30,71,29.7,510,17.00,kg,0.65,0.40,0.55,0.00,Thailand & Vietnam
Red Chili (Cili Merah),Vegetables,2024,31,73,29.8,545,17.80,kg,0.65,0.40,0.55,0.00,Thailand & Vietnam
Red Chili (Cili Merah),Vegetables,2025,33,73,31.1,575,18.20,kg,0.65,0.40,0.55,0.00,Thailand & Vietnam
Red Chili (Cili Merah),Vegetables,2026,35,74,32.1,605,18.50,kg,0.65,0.40,0.55,0.00,Thailand & Vietnam
Red Onion (Bawang),Vegetables,2021,2,495,0.4,1180,6.20,kg,0.92,0.50,0.35,0.00,India & Netherlands
Red Onion (Bawang),Vegetables,2022,3,510,0.6,1340,6.90,kg,0.92,0.50,0.35,0.00,India & Netherlands
Red Onion (Bawang),Vegetables,2023,4,522,0.8,1590,7.80,kg,0.92,0.50,0.35,0.00,India & Pakistan
Red Onion (Bawang),Vegetables,2024,6,530,1.1,1760,8.50,kg,0.92,0.50,0.35,0.00,India & Pakistan
Red Onion (Bawang),Vegetables,2025,9,536,1.7,1840,8.70,kg,0.92,0.50,0.35,0.00,India & China
Red Onion (Bawang),Vegetables,2026,14,540,2.5,1910,8.90,kg,0.92,0.50,0.35,0.00,India & China
Leafy Greens (Sayur),Vegetables,2021,415,475,46.6,1920,6.80,kg,0.50,0.35,0.65,0.00,China & Thailand
Leafy Greens (Sayur),Vegetables,2022,408,492,45.3,2150,7.30,kg,0.50,0.35,0.65,0.00,China & Thailand
Leafy Greens (Sayur),Vegetables,2023,420,502,45.6,2310,7.70,kg,0.50,0.35,0.65,0.00,China & Thailand
Leafy Greens (Sayur),Vegetables,2024,432,510,45.9,2440,8.00,kg,0.50,0.35,0.65,0.00,China & Thailand
Leafy Greens (Sayur),Vegetables,2025,448,512,46.7,2560,8.20,kg,0.50,0.35,0.65,0.00,China & Thailand
Leafy Greens (Sayur),Vegetables,2026,465,515,47.4,2680,8.40,kg,0.50,0.35,0.65,0.00,China & Thailand
Wheat Flour (Tepung),Staples,2021,0,1650,0.0,2240,3.10,kg,0.95,0.40,0.10,0.00,Australia & USA
Wheat Flour (Tepung),Staples,2022,0,1690,0.0,2890,3.55,kg,0.95,0.40,0.10,0.00,Australia & USA
Wheat Flour (Tepung),Staples,2023,0,1720,0.0,3010,3.70,kg,0.95,0.40,0.10,0.00,Australia & USA
Wheat Flour (Tepung),Staples,2024,0,1760,0.0,3150,3.80,kg,0.95,0.40,0.10,0.00,Australia & USA
Wheat Flour (Tepung),Staples,2025,0,1790,0.0,3260,3.90,kg,0.95,0.40,0.10,0.00,Australia & USA
Wheat Flour (Tepung),Staples,2026,0,1820,0.0,3380,3.95,kg,0.95,0.40,0.10,0.00,Australia & USA
Animal Feed Corn,Feed & Inputs,2021,15,3820,0.4,5450,1.45,kg,0.95,0.45,0.15,1.00,Argentina & Brazil
Animal Feed Corn,Feed & Inputs,2022,18,3910,0.5,6820,1.82,kg,0.95,0.45,0.15,1.00,Argentina & Brazil
Animal Feed Corn,Feed & Inputs,2023,22,4020,0.5,7290,1.90,kg,0.95,0.45,0.15,1.00,Argentina & Brazil
Animal Feed Corn,Feed & Inputs,2024,28,4110,0.7,7640,1.96,kg,0.95,0.45,0.15,1.00,Argentina & Brazil
Animal Feed Corn,Feed & Inputs,2025,36,4190,0.9,7920,2.02,kg,0.95,0.45,0.15,1.00,Argentina & Brazil
Animal Feed Corn,Feed & Inputs,2026,48,4250,1.1,8180,2.08,kg,0.95,0.45,0.15,1.00,Argentina & Brazil
Palm Cooking Oil,Staples,2021,18116,420,415.0,820,6.70,kg,0.15,0.30,0.20,0.00,Domestic Surplus
Palm Cooking Oil,Staples,2022,18450,410,418.0,890,6.90,kg,0.15,0.30,0.20,0.00,Domestic Surplus
Palm Cooking Oil,Staples,2023,18550,390,420.0,870,6.90,kg,0.15,0.30,0.20,0.00,Domestic Surplus
Palm Cooking Oil,Staples,2024,18900,380,422.0,890,6.90,kg,0.15,0.30,0.20,0.00,Domestic Surplus
Palm Cooking Oil,Staples,2025,19150,375,424.0,910,6.95,kg,0.15,0.30,0.20,0.00,Domestic Surplus
Palm Cooking Oil,Staples,2026,19400,370,426.0,930,7.00,kg,0.15,0.30,0.20,0.00,Domestic Surplus`;

export const MONTHLY_BASKET_QTY = {
  "Rice (Beras)": 18,
  "Chicken (Ayam)": 9,
  "Chicken Eggs (Telur)": 3,
  "Beef (Daging Lembu)": 2,
  "Marine Fish (Ikan)": 5,
  "Fresh Milk (Susu)": 6,
  "Red Chili (Cili Merah)": 1.5,
  "Red Onion (Bawang)": 3,
  "Leafy Greens (Sayur)": 8,
  "Wheat Flour (Tepung)": 3,
  "Palm Cooking Oil": 4,
};

export const NATIONAL_BILL_SCALE = 2.45;

export function securityTier(ssr) {
  if (ssr >= 90) return { label: "Secure", color: "#34d399", badge: "emerald" };
  if (ssr >= 50) return { label: "Moderate Deficit", color: "#f59e0b", badge: "gold" };
  if (ssr >= 20) return { label: "High Deficit", color: "#fb923c", badge: "gold" };
  return { label: "Critical Import", color: "#fb7185", badge: "rose" };
}

export const FOOD_DATA = (() => {
  const lines = RAW_CSV.trim().split("\n");
  const headers = lines[0].split(",");
  const strCols = new Set(["commodity", "category", "unit", "top_supplier"]);
  return lines.slice(1).map((line) => {
    const vals = line.split(",");
    const r = {};
    headers.forEach((h, i) => {
      r[h] = strCols.has(h) ? vals[i] : Number(vals[i]);
    });
    r.import_dependency_pct = Number(Math.max(0, 100 - r.ssr_pct).toFixed(1));
    r.security_tier = securityTier(r.ssr_pct).label;
    return r;
  });
})();

export function runShockModel({ elnino, flood, usdMyr, feedPct, exportBan }) {
  const baseRows = FOOD_DATA.filter((r) => r.year === 2026);
  const fxShock = Math.max(-0.15, (usdMyr - 4.42) / 4.42);
  const feedShock = Math.max(0, feedPct / 100);

  let baseCoreM = 0;
  let shockCoreM = 0;
  let baseBasket = 0;
  let shockBasket = 0;

  const items = baseRows.map((r) => {
    const banAdd = exportBan && (r.commodity === "Rice (Beras)" || r.commodity === "Red Onion (Bawang)") ? 0.24 : 0;
    const pct = Math.max(
      -0.12,
      r.elnino_beta * 0.34 * elnino +
        r.flood_beta * 0.38 * flood +
        r.fx_beta * 0.90 * fxShock +
        r.feed_beta * 0.55 * feedShock +
        banAdd
    );
    const newPrice = r.retail_price_rm * (1 + pct);
    const newBillM = r.import_bill_rm_m * (1 + Math.max(0, pct * 0.85));
    baseCoreM += r.import_bill_rm_m;
    shockCoreM += newBillM;

    const qty = MONTHLY_BASKET_QTY[r.commodity] || 0;
    baseBasket += qty * r.retail_price_rm;
    shockBasket += qty * newPrice;

    return {
      ...r,
      shock_price_rm: newPrice,
      price_change_pct: pct * 100,
      shock_bill_rm_m: newBillM,
    };
  });

  const baseNatBn = (baseCoreM * NATIONAL_BILL_SCALE) / 1000;
  const shockNatBn = (shockCoreM * NATIONAL_BILL_SCALE) / 1000;
  return {
    baseNatBn,
    shockNatBn,
    extraBn: shockNatBn - baseNatBn,
    baseBasket,
    shockBasket,
    basketDeltaRm: shockBasket - baseBasket,
    basketDeltaPct: ((shockBasket - baseBasket) / Math.max(1, baseBasket)) * 100,
    items,
  };
}

function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function runMonteCarlo({ elnino, flood, usdMyr, feedPct, exportBan, nRuns = 1000 }) {
  const rows = FOOD_DATA.filter((r) => r.year === 2026 && MONTHLY_BASKET_QTY[r.commodity]);
  const totals = new Float64Array(nRuns);
  let sum = 0;

  for (let s = 0; s < nRuns; s++) {
    const elD = Math.max(0, Math.min(1.25, elnino + gauss() * 0.2));
    const flD = Math.max(0, Math.min(1.25, flood + gauss() * 0.2));
    const fxD = (Math.max(4.0, Math.min(5.3, usdMyr + gauss() * 0.14)) - 4.42) / 4.42;
    const fdD = Math.max(0, Math.min(0.75, feedPct / 100 + gauss() * 0.1));
    let total = 0;
    for (const r of rows) {
      const banAdd = exportBan && (r.commodity === "Rice (Beras)" || r.commodity === "Red Onion (Bawang)") ? 0.24 : 0;
      const pct = Math.max(
        -0.1,
        r.elnino_beta * 0.34 * elD +
          r.flood_beta * 0.38 * flD +
          r.fx_beta * 0.90 * fxD +
          r.feed_beta * 0.55 * fdD +
          banAdd
      );
      total += MONTHLY_BASKET_QTY[r.commodity] * r.retail_price_rm * (1 + pct);
    }
    totals[s] = total;
    sum += total;
  }

  const sorted = Float64Array.from(totals).sort();
  return {
    samples: sorted,
    mean: sum / nRuns,
    p50: sorted[Math.floor(nRuns * 0.5)],
    p95: sorted[Math.floor(nRuns * 0.95)],
    min: sorted[0],
    max: sorted[nRuns - 1],
  };
}
