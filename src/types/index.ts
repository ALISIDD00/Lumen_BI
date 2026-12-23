/**
 * Shared domain types.
 * These mirror the future Node/Express + MongoDB API response shapes so the
 * mock services in `src/services` can be swapped for real HTTP calls without
 * touching any UI component.
 */

export type DateRangeKey = "7d" | "30d" | "90d" | "12m" | "custom";

export interface User {
  id: string;
  fullName: string;
  email: string;
  businessName: string;
  role: "owner" | "manager" | "analyst" | "admin";
  avatarUrl?: string;
  createdAt: string;
  status: "active" | "invited" | "suspended";
}

export interface Kpi {
  id: string;
  label: string;
  value: number | null;
  format: "currency" | "number" | "percent";
  changePct: number;
  /** e.g. "vs previous 30 days" */
  comparisonLabel: string;
  hint?: string;
  kind?: "historical" | "forecast";
  source?: string;
  hasPrediction?: boolean;
}

export interface SeriesPoint {
  date: string;
  sales?: number | null;
  revenue?: number | null;
  orders?: number | null;
  profit?: number | null;
  forecast?: number | null;
  lower?: number | null;
  upper?: number | null;
}

export interface CategorySlice {
  name: string;
  value: number;
  share: number;
}

export interface ProductRow {
  id: string;
  name: string;
  category: string;
  unitsSold: number;
  revenue: number;
  changePct: number;
}

export interface RegionRow {
  region: string;
  revenue: number;
  orders: number;
  changePct: number;
}

export interface CustomerSegment {
  segment: string;
  customers: number;
  avgOrderValue: number;
  revenueShare: number;
}

export type DatasetStatus = "ready" | "processing" | "needs-review" | "error";

export interface Dataset {
  id: string;
  name: string;
  source: "csv" | "xlsx";
  uploadedAt: string;
  records: number;
  columns: number;
  sizeKb: number;
  status: DatasetStatus;
  qualityScore: number;
  owner: string;
  quality: DataQuality;
}

export interface DataQuality {
  records: number;
  columns: number;
  missingValues: number;
  duplicates: number;
  invalidValues: number;
  warnings: string[];
}

export interface DatasetColumn {
  name: string;
  type: "date" | "string" | "number" | "currency";
  missingPct: number;
  sample: string;
}

export interface DatasetPreview {
  columns: DatasetColumn[];
  rows: Record<string, string | number>[];
}

export type PredictionStatus = "completed" | "processing" | "failed";

export interface PredictionRun {
  id: string;
  datasetId: string;
  datasetName: string;
  model: "Linear Regression" | "Random Forest Regression";
  horizonDays: 7 | 30 | 90;
  createdAt: string;
  status: PredictionStatus;
  projectedTotal: number;
  trend: "up" | "down" | "flat";
  /** Sample evaluation values only — no real model has been trained yet. */
  sampleMetrics: { mae: number; rmse: number; r2: number };
}

export type InsightTone = "positive" | "neutral" | "risk" | "opportunity";

export interface Insight {
  id: string;
  title: string;
  body: string;
  tone: InsightTone;
  category: "trend" | "opportunity" | "risk" | "key";
  signal: "strong" | "moderate" | "early";
}

export interface Recommendation {
  id: string;
  title: string;
  body: string;
  priority: "high" | "medium" | "low";
}

export type ReportStatus = "ready" | "generating" | "failed";

export interface Report {
  id: string;
  name: string;
  type: "Performance summary" | "Sales analysis" | "Forecast report" | "Data quality";
  createdAt: string;
  range: string;
  status: ReportStatus;
  includes: string[];
}

export interface ActivityEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
  level: "info" | "warning" | "error";
}
