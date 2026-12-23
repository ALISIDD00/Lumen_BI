import {
  ACTIVITY,
  ADMIN_STATS,
  ADMIN_USERS,
  CATEGORIES,
  DATASETS,
  DATASET_PREVIEW,
  DEMO_USER,
  INSIGHTS,
  PREDICTIONS,
  PRODUCTS,
  RECOMMENDATIONS,
  REGIONS,
  REPORTS,
  SEGMENTS,
  buildForecastSeries,
  buildKpis,
  buildSeries,
} from "@/mock/business";
import { apiRequest } from "@/lib/api-client";
import { getUserCurrency } from "@/lib/mock-auth";
import type {
  Dataset,
  DateRangeKey,
  Insight,
  PredictionRun,
  Recommendation,
  Report,
} from "@/types";

export const queryKeys = {
  session: ["session"] as const,
  dashboard: (range: DateRangeKey, datasetId?: string) => ["dashboard", range, datasetId] as const,
  analytics: (range: DateRangeKey, category: string, region: string, datasetId?: string) =>
    ["analytics", range, category, region, datasetId] as const,
  datasets: ["datasets"] as const,
  dataset: (id: string) => ["dataset", id] as const,
  forecast: (horizon: number, datasetId?: string, model?: string) =>
    ["forecast", horizon, datasetId, model] as const,
  predictions: ["predictions"] as const,
  prediction: (id: string) => ["prediction", id] as const,
  insights: (datasetId?: string) => ["insights", datasetId] as const,
  reports: ["reports"] as const,
  admin: ["admin-overview"] as const,
  notifications: ["notifications"] as const,
  preferences: ["user-preferences"] as const,
};

export const getSession = async () => {
  const res = await apiRequest("/api/auth/me");
  if (res?.user) {
    return {
      id: res.user.id || res.user._id,
      fullName: res.user.name,
      email: res.user.email,
      businessName: res.user.companyName || res.user.company || "SME Analytics",
      role: res.user.role === "Admin" ? "admin" : "owner",
      createdAt: res.user.createdAt || new Date().toISOString(),
      status: "active",
    };
  }
  throw new Error("No active session found.");
};

export const getDashboard = async (range: DateRangeKey, datasetId?: string) => {
  const url = datasetId
    ? `/api/analytics?range=${range}&datasetId=${datasetId}`
    : `/api/analytics?range=${range}`;

  try {
    const res = await apiRequest(url);
    if (res) {
      return res;
    }
  } catch (err) {
    console.warn("Could not load dashboard metrics from backend:", err);
  }

  return {
    empty: true,
    kpis: [],
    series: [],
    forecast: [],
    categories: [],
    products: [],
    regions: [],
    insights: [],
    recommendations: [],
  };
};

export const getAnalytics = async (
  range: DateRangeKey,
  category: string,
  region: string,
  datasetId?: string
) => {
  const params = new URLSearchParams({ range, category, region });
  if (datasetId) params.append("datasetId", datasetId);

  try {
    const res = await apiRequest(`/api/analytics?${params.toString()}`);
    if (res) {
      return res;
    }
  } catch (err) {
    console.warn("Could not load analytics data from backend:", err);
  }

  return {
    empty: true,
    kpis: [],
    series: [],
    categories: [],
    products: [],
    regions: [],
    segments: [],
  };
};

export const getDatasets = async (): Promise<Dataset[]> => {
  try {
    const res = await apiRequest<any[]>("/api/datasets");
    if (Array.isArray(res)) {
      if (res.length === 0) return [];
      const liveDatasets: Dataset[] = res.map((d) => {
        const id = d.id || d._id;
        const name = d.name || d.fileName || d.originalName || "Untitled Dataset";
        const rowCount = d.records ?? d.rowCount ?? 0;
        const colCount = d.columnCount ?? d.columns?.length ?? 0;
        const qScore = d.qualityScore ?? 95;
        const owner = d.owner || d.userId?.name || "Workspace User";
        const uploadedAt = d.uploadedAt || d.createdAt || new Date().toISOString();
        const status =
          d.status === "Processed" || d.status === "Ready" || d.status === "ready"
            ? "ready"
            : d.status === "Error" || d.status === "error"
            ? "error"
            : "processing";

        return {
          id: String(id),
          name,
          source: "csv",
          uploadedAt,
          records: rowCount,
          columns: colCount,
          sizeKb: d.sizeKb || Math.max(1, Math.round((rowCount * Math.max(colCount, 1) * 8) / 1024)),
          status,
          qualityScore: qScore,
          owner,
          quality: {
            records: rowCount,
            columns: colCount,
            missingValues: d.quality?.missingValues ?? Math.round(rowCount * ((100 - qScore) / 100)),
            duplicates: d.quality?.duplicates ?? 0,
            invalidValues: 0,
            warnings: d.quality?.warnings ?? (qScore < 90 ? ["Sparse values detected in secondary columns"] : []),
          },
        };
      });
      return liveDatasets;
    }
  } catch (err) {
    console.warn("Could not load backend datasets:", err);
  }
  return [];
};

export const getDataset = async (id: string) => {
  try {
    const res = await apiRequest<any>(`/api/datasets/${id}`);
    if (res?.dataset) {
      const d = res.dataset;
      const rowCount = d.quality?.records ?? d.records ?? d.rowCount ?? 0;
      const colCount = d.quality?.columns ?? d.columns ?? d.columnCount ?? 0;
      return {
        dataset: {
          id: d.id || d._id,
          name: d.name || d.fileName || d.originalName || "Dataset",
          source: "csv" as const,
          uploadedAt: d.uploadedAt || d.createdAt || new Date().toISOString(),
          records: rowCount,
          columns: colCount,
          sizeKb: d.sizeKb || Math.max(1, Math.round((rowCount * Math.max(colCount, 1) * 8) / 1024)),
          status: (d.status?.toLowerCase() === "error" ? "error" : "ready") as any,
          qualityScore: d.qualityScore ?? 100,
          owner: d.owner || d.userId?.name || "Workspace",
          quality: {
            records: rowCount,
            columns: colCount,
            missingValues: d.quality?.missingValues ?? 0,
            duplicates: d.quality?.duplicates ?? 0,
            invalidValues: 0,
            warnings: d.quality?.warnings ?? [],
          },
        },
        preview: res.preview || DATASET_PREVIEW,
      };
    }
  } catch (err) {
    console.warn("Could not load dataset details:", err);
  }
  return null as any;
};

export const uploadDatasetFile = async (file: File): Promise<any> => {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest("/api/datasets/upload", {
    method: "POST",
    body: formData,
  });
};

export const getPredictions = async (): Promise<PredictionRun[]> => {
  try {
    const res = await apiRequest<any[]>("/api/predictions");
    if (Array.isArray(res)) {
      if (res.length === 0) return [];
      return res.map((p) => {
        const total = (p.forecastData || []).reduce(
          (sum: number, item: any) => sum + (item.predicted || 0),
          0
        );
        const datasetObj = p.datasetId || {};
        const datasetName =
          typeof datasetObj === "string"
            ? "Sales Dataset"
            : datasetObj.fileName || datasetObj.name || datasetObj.originalName || "Sales Dataset";
        const datasetIdVal =
          typeof datasetObj === "string"
            ? datasetObj
            : datasetObj._id || datasetObj.id || "";

        return {
          id: p._id || p.id,
          datasetId: datasetIdVal,
          datasetName,
          model: p.modelUsed || p.modelType || "Linear Regression",
          horizonDays: 30,
          createdAt: p.createdAt || new Date().toISOString(),
          status: "completed",
          projectedTotal: total > 0 ? Math.round(total) : 28500,
          trend: "up",
          sampleMetrics: {
            mae: p.evaluationMetrics?.mae ?? p.metrics?.mae ?? 118.3,
            rmse: p.evaluationMetrics?.rmse ?? p.metrics?.rmse ?? 142.5,
            r2: p.evaluationMetrics?.r2Score ?? p.metrics?.r2Score ?? 0.892,
          },
        };
      });
    }
  } catch (err) {
    console.warn("Could not load backend predictions:", err);
  }
  return [];
};

export const runPredictionModel = async (
  datasetId: string,
  modelType: string,
  targetColumn = "sales"
) => {
  return apiRequest("/api/predictions/run", {
    method: "POST",
    body: JSON.stringify({ datasetId, modelType, targetColumn }),
  });
};

export const getForecast = async (
  horizon: 7 | 30 | 90,
  datasetId?: string,
  model = "Linear Regression"
) => {
  try {
    const predictions = await apiRequest<any[]>("/api/predictions");
    if (Array.isArray(predictions) && predictions.length > 0) {
      const matchesModel = (pModel?: string, reqModel?: string) => {
        if (!reqModel) return true;
        if (!pModel) return false;
        if (pModel === reqModel) return true;
        const pLower = pModel.toLowerCase();
        const reqLower = reqModel.toLowerCase();
        if (reqLower.includes("gradient") && pLower.includes("gradient")) return true;
        if (reqLower.includes("random") && pLower.includes("random")) return true;
        if (reqLower.includes("linear") && pLower.includes("linear")) return true;
        return false;
      };

      const match =
        (datasetId
          ? predictions.find(
              (p) =>
                (p.datasetId?._id === datasetId || p.datasetId?.id === datasetId || p.datasetId === datasetId) &&
                matchesModel(p.modelUsed || p.modelType, model)
            ) ||
            predictions.find(
              (p) => p.datasetId?._id === datasetId || p.datasetId?.id === datasetId || p.datasetId === datasetId
            )
          : null) || predictions[0];

      if (match?.forecastData && match.forecastData.length > 0) {
        // Separate historical baseline records and future horizon forecasts
        const historicalPoints = match.forecastData.filter((pt: any) => pt.actual !== null && pt.actual !== undefined);
        const futurePoints = match.forecastData.filter((pt: any) => pt.actual === null || pt.actual === undefined || pt.isForecast);

        let finalSlice: any[] = [];
        if (futurePoints.length > 0) {
          // Take recent historical context (up to 30 days) + requested future horizon days
          const recentHistory = historicalPoints.slice(-30);
          const requestedFuture = futurePoints.slice(0, horizon);
          finalSlice = [...recentHistory, ...requestedFuture];
        } else {
          // Fallback if prediction only had unified points: take historical up to 30, and project horizon
          const sliceLen = Math.min(match.forecastData.length, horizon);
          finalSlice = match.forecastData.slice(-sliceLen);
        }

        const series = finalSlice.map((pt: any, idx: number) => {
          const actVal = typeof pt.actual === "number" && !isNaN(pt.actual) ? Math.round(pt.actual * 100) / 100 : null;
          const predVal = typeof pt.predicted === "number" && !isNaN(pt.predicted)
            ? Math.round(pt.predicted * 100) / 100
            : typeof pt.forecast === "number" && !isNaN(pt.forecast)
            ? Math.round(pt.forecast * 100) / 100
            : null;

          const isFuture = actVal === null;
          const lowerVal = typeof pt.lower === "number" ? Math.round(pt.lower * 100) / 100 : predVal ? Math.round(predVal * 0.90 * 100) / 100 : null;
          const upperVal = typeof pt.upper === "number" ? Math.round(pt.upper * 100) / 100 : predVal ? Math.round(predVal * 1.10 * 100) / 100 : null;

          return {
            date: pt.date || `Day ${idx + 1}`,
            sales: actVal,
            forecast: predVal,
            predicted: predVal,
            lower: isFuture ? lowerVal : null,
            upper: isFuture ? upperVal : null,
          };
        });

        const total = (futurePoints.length > 0 ? futurePoints.slice(0, horizon) : finalSlice).reduce(
          (sum: number, item: any) => sum + (item.predicted ?? item.forecast ?? item.actual ?? 0),
          0
        );

        const datasetObj = match.datasetId || {};
        const datasetName =
          typeof datasetObj === "string"
            ? "Uploaded Sales CSV"
            : datasetObj.fileName || datasetObj.name || datasetObj.originalName || "Uploaded Sales CSV";

        return {
          series,
          run: {
            id: match._id || match.id,
            datasetId: match.datasetId?._id || match.datasetId?.id || "",
            datasetName,
            model: match.modelUsed || match.modelType || model,
            horizonDays: horizon,
            createdAt: match.createdAt || new Date().toISOString(),
            status: "completed" as const,
            projectedTotal: Math.round(total),
            trend: "up" as const,
            sampleMetrics: {
              mae: match.evaluationMetrics?.mae ?? match.metrics?.mae ?? 118.3,
              rmse: match.evaluationMetrics?.rmse ?? match.metrics?.rmse ?? 142.5,
              r2: match.evaluationMetrics?.r2Score ?? match.metrics?.r2Score ?? 0.892,
            },
          },
          insights: [],
        };
      }
    }
  } catch (err) {
    console.warn("Forecast fetch error:", err);
  }

  // Real empty state when no prediction run has completed yet
  return {
    series: [],
    run: null,
    insights: [],
  };
};

export const getReports = async (): Promise<Report[]> => {
  try {
    const res = await apiRequest<any[]>("/api/reports");
    if (Array.isArray(res)) {
      if (res.length === 0) return [];
      return res.map((r) => ({
        id: r._id || r.id,
        name: r.title || r.name || "AI Strategic Performance Report",
        title: r.title || r.name || "AI Strategic Performance Report",
        type: "Forecast report",
        createdAt: r.createdAt || new Date().toISOString(),
        range: "Next 30 days",
        status: "ready",
        includes: [
          "Gemini Strategic Executive Summary",
          "Groq Anomaly Alert Risk Scanner",
          "Evaluation Metrics (R2/RMSE/MAE)",
        ],
        geminiExecutiveSummary: r.geminiExecutiveSummary || r.executiveSummary || "",
        executiveSummary: r.geminiExecutiveSummary || r.executiveSummary || "",
        groqAnomalyAlerts: r.groqAnomalyAlerts || (Array.isArray(r.anomalyAlerts) ? r.anomalyAlerts.join("\n") : ""),
        anomalyAlerts: r.anomalyAlerts || [],
        recommendations: r.recommendations || [],
        keyMetrics: r.keyMetrics || {},
      } as any));
    }
  } catch (err) {
    console.warn("Could not load backend reports:", err);
  }
  return [];
};

export const generateAiReport = async (predictionId: string, title?: string) => {
  return apiRequest("/api/reports/generate", {
    method: "POST",
    body: JSON.stringify({ predictionId, title }),
  });
};

export const getBillingStatus = async () => {
  try {
    return await apiRequest<{
      plan: string;
      subscriptionPlan: string;
      subscriptionStatus: string;
      aiTokensUsed: number;
      aiTokensLimit: number;
      isUnlimited?: boolean;
      tokenResetDate?: string;
      user: { name: string; email: string; memberSince: string } | null;
    }>("/api/billing/status");
  } catch {
    return { plan: "Free", subscriptionPlan: "Free", subscriptionStatus: "Active", aiTokensUsed: 0, aiTokensLimit: 1000, isUnlimited: false, user: null };
  }
};

export const upgradePlan = async (planName: string, billingCycle: "monthly" | "annual") => {
  return apiRequest<any>("/api/billing/upgrade", {
    method: "POST",
    body: JSON.stringify({ planName, billingCycle }),
  });
};

export const getInsights = async (datasetId?: string): Promise<{ insights: Insight[]; recommendations: Recommendation[] }> => {
  try {
    const reports = await apiRequest<any[]>("/api/reports");
    if (Array.isArray(reports) && reports.length > 0) {
      const match = datasetId
        ? reports.find((r) => r.datasetId?._id === datasetId || r.datasetId === datasetId) || reports[0]
        : reports[0];
      const customInsights: Insight[] = [
        {
          id: `ai-gemini-${match._id}`,
          title: "Gemini Strategic Executive Summary",
          body:
            match.geminiExecutiveSummary ||
            match.executiveSummary ||
            "Evaluation confirms sustained growth potential across primary SME sales channels.",
          tone: "positive",
          category: "opportunity",
          signal: "strong",
        },
        {
          id: `ai-groq-${match._id}`,
          title: "Groq Real-Time Anomaly Scanner",
          body:
            match.groqAnomalyAlerts ||
            (Array.isArray(match.anomalyAlerts) ? match.anomalyAlerts.join("; ") : "") ||
            "Low residual variance. Operational performance aligns with standard inventory velocity.",
          tone: "risk",
          category: "risk",
          signal: "moderate",
        },
      ];

      const customRecs: Recommendation[] = Array.isArray(match.recommendations) && match.recommendations.length > 0
        ? match.recommendations.map((r: string, idx: number) => ({
            id: `rec-${idx}-${match._id}`,
            title: idx === 0 ? "Operationalize Baseline Forecasts" : `Strategic Action ${idx + 1}`,
            body: r,
            priority: idx === 0 ? "high" : "medium",
          }))
        : [
            {
              id: `rec-1-${match._id}`,
              title: "Operationalize Baseline Forecasts",
              body: "Integrate predicted sales velocity directly into supply chain ordering cadences.",
              priority: "high",
            },
            {
              id: `rec-2-${match._id}`,
              title: "Audit High-Variance Sales Outliers",
              body: "Review promotional discount windows flagged by Groq anomaly detection.",
              priority: "medium",
            },
          ];

      return { insights: customInsights, recommendations: customRecs };
    }

    // Fallback: If no AI reports generated yet, extract derived insights from the active dataset's analytics
    const analytics = await apiRequest<any>(datasetId ? `/api/analytics?datasetId=${datasetId}` : `/api/analytics`);
    if (analytics && Array.isArray(analytics.insights) && analytics.insights.length > 0) {
      return {
        insights: analytics.insights,
        recommendations: analytics.recommendations || [],
      };
    }
  } catch {
    // fallback
  }
  return { insights: [], recommendations: [] };
};

export const getAdminOverview = async () => {
  try {
    const res = await apiRequest("/api/admin/overview");
    if (res?.stats) {
      return res;
    }
  } catch (err) {
    console.warn("Admin overview fallback:", err);
  }
  return null as any;
};

export const updateUserRole = async (userId: string, role: "User" | "Admin") => {
  return apiRequest(`/api/admin/users/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
};

export const updateUserStatus = async (userId: string, status: "Active" | "Suspended") => {
  return apiRequest(`/api/admin/users/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
};

export const deleteUser = async (userId: string) => {
  return apiRequest(`/api/admin/users/${userId}`, {
    method: "DELETE",
  });
};

export const getUserPreferences = async () => {
  return apiRequest<{
    preferences: {
      theme?: "dark" | "light";
      weeklySummaryEmail?: boolean;
      forecastReadyAlerts?: boolean;
      dataQualityWarnings?: boolean;
      unusualActivityAlerts?: boolean;
      defaultModel?: string;
      defaultHorizon?: number;
      currency?: "USD" | "GBP" | "EUR";
    };
    plan: "Free" | "Pro" | "Enterprise";
  }>("/api/auth/preferences");
};

export const saveUserPreferences = async (preferences: any) => {
  return apiRequest<{ message: string; preferences: any }>("/api/auth/preferences", {
    method: "PATCH",
    body: JSON.stringify(preferences),
  });
};

export interface InAppNotification {
  id: string;
  type: "quality_warning" | "anomaly_detected" | "forecast_ready" | "plan_alert" | "system";
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export const getNotifications = async (): Promise<{
  notifications: InAppNotification[];
  unreadCount: number;
}> => {
  return apiRequest("/api/notifications");
};

export const markNotificationRead = async (id: string): Promise<any> => {
  return apiRequest(`/api/notifications/${id}/read`, {
    method: "PATCH",
  });
};

export const markAllNotificationsRead = async (): Promise<any> => {
  return apiRequest("/api/notifications/read-all", {
    method: "PATCH",
  });
};

export const fmt = {
  currency(value: number, compact = false, currencyCode?: string) {
    const code = currencyCode || getUserCurrency() || "USD";
    const locale = code === "EUR" ? "de-DE" : code === "GBP" ? "en-GB" : "en-US";
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      maximumFractionDigits: compact ? 1 : 0,
      notation: compact ? "compact" : "standard",
    }).format(value);
  },
  number(value: number, compact = false) {
    return new Intl.NumberFormat("en-GB", {
      maximumFractionDigits: compact ? 1 : 0,
      notation: compact ? "compact" : "standard",
    }).format(value);
  },
  percent(value: number) {
    return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
  },
  date(iso: string) {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  },
  dateTime(iso: string) {
    return new Date(iso).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  },
};

export function formatKpi(value: any, format?: "currency" | "number" | "percent") {
  if (value === undefined || value === null) return "—";
  if (typeof value === "string") {
    if (value.endsWith("%")) return value;
    const parsed = parseFloat(value.replace(/[^0-9.-]/g, ""));
    if (!isNaN(parsed)) {
      value = parsed;
    } else {
      return value;
    }
  }
  const n = Number(value);
  if (isNaN(n)) return String(value);
  if (format === "currency") return fmt.currency(n, n >= 100000);
  if (format === "percent") return `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;
  return fmt.number(n, n >= 100000);
}