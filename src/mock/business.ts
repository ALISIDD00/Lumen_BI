import type {
  ActivityEntry,
  CategorySlice,
  CustomerSegment,
  Dataset,
  DatasetPreview,
  Insight,
  Kpi,
  PredictionRun,
  ProductRow,
  Recommendation,
  RegionRow,
  Report,
  SeriesPoint,
  User,
  DateRangeKey,
} from "@/types";

/**
 * MOCK / DEMO DATA ONLY.
 * Replace with real API payloads (Node/Express + MongoDB, Python ML service)
 * by rewriting the functions in `src/services/*`. Nothing here is imported
 * directly by UI components.
 */

export const DEMO_USER: User = {
  id: "usr_001",
  fullName: "Alex Mensah",
  email: "alex@brightlane.co",
  businessName: "Brightlane Trading Ltd",
  role: "owner",
  createdAt: "2026-01-14T09:12:00Z",
  status: "active",
};

const RANGE_DAYS: Record<Exclude<DateRangeKey, "custom">, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "12m": 365,
};

export const RANGE_LABELS: Record<DateRangeKey, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 3 months",
  "12m": "Last 12 months",
  custom: "Custom range",
};

/** Deterministic pseudo-random so the demo data never flickers between renders. */
function seeded(i: number, seed = 7) {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function dayLabel(d: Date, monthly: boolean) {
  return monthly
    ? d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" })
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function buildSeries(range: DateRangeKey): SeriesPoint[] {
  const days = RANGE_DAYS[(range === "custom" ? "30d" : range) as Exclude<DateRangeKey, "custom">];
  const monthly = days > 120;
  const buckets = monthly ? 12 : days;
  const step = monthly ? 30 : 1;
  const base = monthly ? 128000 : 4200;
  const now = new Date("2026-08-25T00:00:00Z");

  return Array.from({ length: buckets }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (buckets - 1 - i) * step);
    const growth = 1 + (i / buckets) * 0.28;
    const wave = 1 + Math.sin(i / (monthly ? 2.4 : 3.6)) * 0.09;
    const noise = 0.94 + seeded(i) * 0.13;
    const sales = Math.round(base * growth * wave * noise);
    return {
      date: dayLabel(d, monthly),
      sales,
      revenue: Math.round(sales * 1.16),
      orders: Math.round(sales / (monthly ? 82 : 78)),
      profit: Math.round(sales * (0.21 + seeded(i, 3) * 0.05)),
      forecast: null,
      lower: null,
      upper: null,
    } satisfies SeriesPoint;
  });
}

export function buildForecastSeries(horizon: 7 | 30 | 90): SeriesPoint[] {
  const history = buildSeries(horizon === 7 ? "30d" : horizon === 30 ? "90d" : "12m");
  const monthly = horizon === 90;
  const last = history[history.length - 1];
  const lastSales = last?.sales ?? 4500;
  const points = monthly ? 3 : horizon === 7 ? 7 : 30;
  const start = new Date("2026-08-25T00:00:00Z");

  const stitched: SeriesPoint[] = history.map((p) => ({ ...p }));
  const bridge = stitched[stitched.length - 1];
  if (bridge) {
    bridge.forecast = bridge.sales ?? null;
    bridge.lower = bridge.sales ?? null;
    bridge.upper = bridge.sales ?? null;
  }

  for (let i = 1; i <= points; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i * (monthly ? 30 : 1));
    const drift = 1 + i * (monthly ? 0.035 : 0.006);
    const wave = 1 + Math.sin(i / 3.4) * 0.05;
    const value = Math.round(lastSales * drift * wave * (monthly ? 30 : 1));
    const spread = 0.055 + i * 0.0045;
    stitched.push({
      date: dayLabel(d, monthly),
      sales: null,
      forecast: value,
      lower: Math.round(value * (1 - spread)),
      upper: Math.round(value * (1 + spread)),
    });
  }
  return stitched;
}

export function buildKpis(range: DateRangeKey): Kpi[] {
  const series = buildSeries(range);
  const sum = (k: keyof SeriesPoint) =>
    series.reduce((a, p) => a + (Number(p[k]) || 0), 0);
  const comparisonLabel = `vs previous ${RANGE_LABELS[range].replace("Last ", "").toLowerCase()}`;
  const sales = sum("sales");
  const revenue = sum("revenue");
  const orders = sum("orders");
  const profit = sum("profit");

  return [
    { id: "sales", label: "Total sales", value: sales, format: "currency", changePct: 8.4, comparisonLabel },
    { id: "revenue", label: "Revenue", value: revenue, format: "currency", changePct: 6.1, comparisonLabel },
    { id: "orders", label: "Orders", value: orders, format: "number", changePct: 4.2, comparisonLabel },
    { id: "profit", label: "Profit", value: profit, format: "currency", changePct: -1.8, comparisonLabel },
    { id: "growth", label: "Growth rate", value: 8.4, format: "percent", changePct: 1.6, comparisonLabel },
    {
      id: "predicted",
      label: "Predicted sales",
      value: Math.round(sales * 1.07),
      format: "currency",
      changePct: 7.0,
      comparisonLabel: "estimate for the next period",
      hint: "Demo estimate — the machine learning service is not connected yet.",
      kind: "forecast",
    },
  ];
}

export const CATEGORIES: CategorySlice[] = [
  { name: "Beverages", value: 412500, share: 31 },
  { name: "Packaged foods", value: 318900, share: 24 },
  { name: "Household", value: 241300, share: 18 },
  { name: "Personal care", value: 187600, share: 14 },
  { name: "Stationery", value: 168400, share: 13 },
];

export const PRODUCTS: ProductRow[] = [
  { id: "p1", name: "Zesta Sparkling 500ml", category: "Beverages", unitsSold: 18420, revenue: 214300, changePct: 12.4 },
  { id: "p2", name: "Goldline Rice 5kg", category: "Packaged foods", unitsSold: 9210, revenue: 186700, changePct: 7.9 },
  { id: "p3", name: "PureCare Hand Wash", category: "Personal care", unitsSold: 12750, revenue: 132400, changePct: 3.1 },
  { id: "p4", name: "HomeFresh Detergent 2kg", category: "Household", unitsSold: 8640, revenue: 121800, changePct: -4.6 },
  { id: "p5", name: "Morning Blend Coffee", category: "Beverages", unitsSold: 7310, revenue: 108900, changePct: 9.8 },
  { id: "p6", name: "NoteWell A4 Pads", category: "Stationery", unitsSold: 14980, revenue: 74600, changePct: -2.2 },
  { id: "p7", name: "Sunfield Cooking Oil 3L", category: "Packaged foods", unitsSold: 6120, revenue: 98200, changePct: 5.4 },
  { id: "p8", name: "BrightGlow Bulb 9W", category: "Household", unitsSold: 10240, revenue: 61200, changePct: 1.2 },
];

export const REGIONS: RegionRow[] = [
  { region: "Greater Accra", revenue: 486200, orders: 6120, changePct: 9.2 },
  { region: "Ashanti", revenue: 352700, orders: 4480, changePct: 5.6 },
  { region: "Western", revenue: 214800, orders: 2710, changePct: -2.4 },
  { region: "Northern", revenue: 168900, orders: 2050, changePct: 3.8 },
  { region: "Eastern", revenue: 141300, orders: 1790, changePct: 1.1 },
];

export const SEGMENTS: CustomerSegment[] = [
  { segment: "Repeat retail buyers", customers: 1840, avgOrderValue: 86, revenueShare: 42 },
  { segment: "Wholesale accounts", customers: 210, avgOrderValue: 640, revenueShare: 34 },
  { segment: "New customers", customers: 960, avgOrderValue: 58, revenueShare: 15 },
  { segment: "Occasional buyers", customers: 1320, avgOrderValue: 34, revenueShare: 9 },
];

const quality = (
  records: number,
  columns: number,
  missingValues: number,
  duplicates: number,
  invalidValues: number,
  warnings: string[] = [],
) => ({ records, columns, missingValues, duplicates, invalidValues, warnings });

export const DATASETS: Dataset[] = [
  {
    id: "ds_2026_08_sales",
    name: "sales_master_2026.csv",
    source: "csv",
    uploadedAt: "2026-08-24T14:22:00Z",
    records: 48210,
    columns: 11,
    sizeKb: 4820,
    status: "ready",
    qualityScore: 96,
    owner: "Alex Mensah",
    quality: quality(48210, 11, 132, 18, 4, ["4 rows have a unit price of 0 and were flagged for review."]),
  },
  {
    id: "ds_q2_orders",
    name: "orders_q2.xlsx",
    source: "xlsx",
    uploadedAt: "2026-08-19T08:41:00Z",
    records: 12904,
    columns: 9,
    sizeKb: 1980,
    status: "needs-review",
    qualityScore: 78,
    owner: "Alex Mensah",
    quality: quality(12904, 9, 1420, 260, 88, [
      "1,420 missing values in the customer_region column.",
      "260 duplicate order IDs detected.",
    ]),
  },
  {
    id: "ds_products",
    name: "product_catalogue.csv",
    source: "csv",
    uploadedAt: "2026-08-11T16:05:00Z",
    records: 842,
    columns: 7,
    sizeKb: 210,
    status: "ready",
    qualityScore: 99,
    owner: "Priya Raman",
    quality: quality(842, 7, 3, 0, 0),
  },
  {
    id: "ds_upload_live",
    name: "sales_july_export.csv",
    source: "csv",
    uploadedAt: "2026-08-25T07:02:00Z",
    records: 21430,
    columns: 11,
    sizeKb: 2210,
    status: "processing",
    owner: "Alex Mensah",
    qualityScore: 0,
    quality: quality(21430, 11, 0, 0, 0),
  },
  {
    id: "ds_broken",
    name: "legacy_pos_dump.xlsx",
    source: "xlsx",
    uploadedAt: "2026-07-30T11:47:00Z",
    records: 0,
    columns: 0,
    sizeKb: 640,
    status: "error",
    qualityScore: 0,
    owner: "Kofi Adjei",
    quality: quality(0, 0, 0, 0, 0, ["The file could not be parsed. No date column was found."]),
  },
];

export const DATASET_PREVIEW: DatasetPreview = {
  columns: [
    { name: "order_date", type: "date", missingPct: 0, sample: "2026-08-14" },
    { name: "order_id", type: "string", missingPct: 0, sample: "ORD-208411" },
    { name: "product", type: "string", missingPct: 0.1, sample: "Zesta Sparkling 500ml" },
    { name: "category", type: "string", missingPct: 0.4, sample: "Beverages" },
    { name: "region", type: "string", missingPct: 2.8, sample: "Greater Accra" },
    { name: "quantity", type: "number", missingPct: 0, sample: "12" },
    { name: "unit_price", type: "currency", missingPct: 0.2, sample: "11.50" },
    { name: "total_amount", type: "currency", missingPct: 0, sample: "138.00" },
  ],
  rows: [
    { order_date: "2026-08-14", order_id: "ORD-208411", product: "Zesta Sparkling 500ml", category: "Beverages", region: "Greater Accra", quantity: 12, unit_price: 11.5, total_amount: 138 },
    { order_date: "2026-08-14", order_id: "ORD-208412", product: "Goldline Rice 5kg", category: "Packaged foods", region: "Ashanti", quantity: 4, unit_price: 42.0, total_amount: 168 },
    { order_date: "2026-08-15", order_id: "ORD-208418", product: "PureCare Hand Wash", category: "Personal care", region: "Western", quantity: 9, unit_price: 8.75, total_amount: 78.75 },
    { order_date: "2026-08-15", order_id: "ORD-208421", product: "HomeFresh Detergent 2kg", category: "Household", region: "", quantity: 3, unit_price: 18.4, total_amount: 55.2 },
    { order_date: "2026-08-16", order_id: "ORD-208430", product: "Morning Blend Coffee", category: "Beverages", region: "Greater Accra", quantity: 6, unit_price: 22.0, total_amount: 132 },
    { order_date: "2026-08-16", order_id: "ORD-208431", product: "NoteWell A4 Pads", category: "Stationery", region: "Eastern", quantity: 20, unit_price: 4.9, total_amount: 98 },
    { order_date: "2026-08-17", order_id: "ORD-208444", product: "Sunfield Cooking Oil 3L", category: "Packaged foods", region: "Northern", quantity: 5, unit_price: 26.5, total_amount: 132.5 },
    { order_date: "2026-08-17", order_id: "ORD-208445", product: "BrightGlow Bulb 9W", category: "Household", region: "Ashanti", quantity: 15, unit_price: 5.95, total_amount: 89.25 },
  ],
};

export const PREDICTIONS: PredictionRun[] = [
  {
    id: "PRD-1042",
    datasetId: "ds_2026_08_sales",
    datasetName: "sales_master_2026.csv",
    model: "Random Forest Regression",
    horizonDays: 30,
    createdAt: "2026-08-24T15:10:00Z",
    status: "completed",
    projectedTotal: 148900,
    trend: "up",
    sampleMetrics: { mae: 412, rmse: 578, r2: 0.87 },
  },
  {
    id: "PRD-1041",
    datasetId: "ds_2026_08_sales",
    datasetName: "sales_master_2026.csv",
    model: "Linear Regression",
    horizonDays: 7,
    createdAt: "2026-08-22T10:02:00Z",
    status: "completed",
    projectedTotal: 34200,
    trend: "up",
    sampleMetrics: { mae: 488, rmse: 651, r2: 0.79 },
  },
  {
    id: "PRD-1040",
    datasetId: "ds_q2_orders",
    datasetName: "orders_q2.xlsx",
    model: "Random Forest Regression",
    horizonDays: 90,
    createdAt: "2026-08-18T09:31:00Z",
    status: "completed",
    projectedTotal: 402800,
    trend: "flat",
    sampleMetrics: { mae: 690, rmse: 902, r2: 0.71 },
  },
  {
    id: "PRD-1039",
    datasetId: "ds_upload_live",
    datasetName: "sales_july_export.csv",
    model: "Linear Regression",
    horizonDays: 30,
    createdAt: "2026-08-25T07:20:00Z",
    status: "processing",
    projectedTotal: 0,
    trend: "flat",
    sampleMetrics: { mae: 0, rmse: 0, r2: 0 },
  },
  {
    id: "PRD-1038",
    datasetId: "ds_broken",
    datasetName: "legacy_pos_dump.xlsx",
    model: "Linear Regression",
    horizonDays: 30,
    createdAt: "2026-07-30T12:02:00Z",
    status: "failed",
    projectedTotal: 0,
    trend: "flat",
    sampleMetrics: { mae: 0, rmse: 0, r2: 0 },
  },
];

export const INSIGHTS: Insight[] = [
  {
    id: "in1",
    title: "Sales are trending upward",
    body: "Total sales increased by 8.4% compared with the previous period, with the strongest movement in the last two weeks.",
    tone: "positive",
    category: "key",
    signal: "strong",
  },
  {
    id: "in2",
    title: "Beverages is the strongest-performing category",
    body: "Beverages contributed 31% of total revenue, led by Zesta Sparkling 500ml.",
    tone: "positive",
    category: "key",
    signal: "strong",
  },
  {
    id: "in3",
    title: "Weekend order volume is consistently higher",
    body: "Order counts on Fridays and Saturdays are around 22% above the weekly average across the selected period.",
    tone: "neutral",
    category: "trend",
    signal: "moderate",
  },
  {
    id: "in4",
    title: "Profit margin softened slightly",
    body: "Profit fell 1.8% while revenue grew, which suggests discounting or higher unit costs on some products.",
    tone: "risk",
    category: "risk",
    signal: "moderate",
  },
  {
    id: "in5",
    title: "HomeFresh Detergent sales are weakening",
    body: "Units sold dropped 4.6% versus the previous period after three stable months.",
    tone: "risk",
    category: "risk",
    signal: "moderate",
  },
  {
    id: "in6",
    title: "Greater Accra has room to grow further",
    body: "Greater Accra grew 9.2% and still holds the highest average order value, so additional demand may be available.",
    tone: "opportunity",
    category: "opportunity",
    signal: "moderate",
  },
  {
    id: "in7",
    title: "Coffee demand is building early",
    body: "Morning Blend Coffee grew 9.8% from a small base — an early signal worth watching for the next period.",
    tone: "opportunity",
    category: "opportunity",
    signal: "early",
  },
  {
    id: "in8",
    title: "Sales may continue to increase next period",
    body: "Based on the available historical data, the demo forecast suggests a moderate increase over the next 30 days. This is an estimate, not a guaranteed outcome.",
    tone: "neutral",
    category: "trend",
    signal: "early",
  },
];

export const RECOMMENDATIONS: Recommendation[] = [
  {
    id: "rc1",
    title: "Review inventory for high-performing products",
    body: "Zesta Sparkling and Goldline Rice are growing fastest. Check stock cover before the next reorder cycle.",
    priority: "high",
  },
  {
    id: "rc2",
    title: "Investigate the profit dip",
    body: "Compare unit prices and discounts for Household products against last period to find the margin change.",
    priority: "high",
  },
  {
    id: "rc3",
    title: "Monitor products with declining sales",
    body: "HomeFresh Detergent and NoteWell A4 Pads both declined. Consider a promotion or a smaller reorder.",
    priority: "medium",
  },
  {
    id: "rc4",
    title: "Focus marketing on strong categories",
    body: "Beverages and Packaged foods together drive 55% of revenue and respond well to weekend campaigns.",
    priority: "medium",
  },
  {
    id: "rc5",
    title: "Fix data quality in orders_q2.xlsx",
    body: "1,420 missing region values limit regional analysis. Cleaning this file improves future forecasts.",
    priority: "low",
  },
];

export const REPORTS: Report[] = [
  {
    id: "rep_1201",
    name: "August performance summary",
    type: "Performance summary",
    createdAt: "2026-08-24T16:40:00Z",
    range: "01 Aug – 24 Aug 2026",
    status: "ready",
    includes: ["Charts", "Insights"],
  },
  {
    id: "rep_1200",
    name: "Q2 sales analysis",
    type: "Sales analysis",
    createdAt: "2026-08-12T09:15:00Z",
    range: "01 Apr – 30 Jun 2026",
    status: "ready",
    includes: ["Charts", "Tables"],
  },
  {
    id: "rep_1199",
    name: "30-day forecast report",
    type: "Forecast report",
    createdAt: "2026-08-25T07:25:00Z",
    range: "26 Aug – 24 Sep 2026",
    status: "generating",
    includes: ["Charts", "Predictions", "Insights"],
  },
  {
    id: "rep_1198",
    name: "Data quality review",
    type: "Data quality",
    createdAt: "2026-07-30T12:10:00Z",
    range: "All datasets",
    status: "failed",
    includes: ["Tables"],
  },
];

export const ADMIN_USERS: User[] = [
  DEMO_USER,
  { id: "usr_002", fullName: "Priya Raman", email: "priya@brightlane.co", businessName: "Brightlane Trading Ltd", role: "analyst", createdAt: "2026-02-02T11:00:00Z", status: "active" },
  { id: "usr_003", fullName: "Kofi Adjei", email: "kofi@adjeifoods.com", businessName: "Adjei Foods", role: "manager", createdAt: "2026-03-18T13:24:00Z", status: "active" },
  { id: "usr_004", fullName: "Lena Fischer", email: "lena@nordicsupply.eu", businessName: "Nordic Supply", role: "owner", createdAt: "2026-04-09T08:05:00Z", status: "invited" },
  { id: "usr_005", fullName: "Samir Haddad", email: "samir@haddadretail.com", businessName: "Haddad Retail", role: "owner", createdAt: "2026-05-21T15:44:00Z", status: "suspended" },
  { id: "usr_006", fullName: "Grace Okonkwo", email: "grace@okonkwostores.ng", businessName: "Okonkwo Stores", role: "manager", createdAt: "2026-06-30T10:12:00Z", status: "active" },
];

export const ACTIVITY: ActivityEntry[] = [
  { id: "ac1", actor: "Alex Mensah", action: "Uploaded dataset", target: "sales_july_export.csv", at: "2026-08-25T07:02:00Z", level: "info" },
  { id: "ac2", actor: "System", action: "Prediction queued", target: "PRD-1039", at: "2026-08-25T07:20:00Z", level: "info" },
  { id: "ac3", actor: "Priya Raman", action: "Generated report", target: "30-day forecast report", at: "2026-08-25T07:25:00Z", level: "info" },
  { id: "ac4", actor: "System", action: "Validation warning", target: "orders_q2.xlsx", at: "2026-08-19T08:44:00Z", level: "warning" },
  { id: "ac5", actor: "System", action: "Parsing failed", target: "legacy_pos_dump.xlsx", at: "2026-07-30T11:47:00Z", level: "error" },
  { id: "ac6", actor: "Kofi Adjei", action: "Signed in", target: "Web app", at: "2026-08-24T18:31:00Z", level: "info" },
];

export const ADMIN_STATS = {
  totalUsers: 128,
  activeUsers: 94,
  datasets: 412,
  predictions: 1043,
  reports: 386,
  systemStatus: "operational" as const,
};
