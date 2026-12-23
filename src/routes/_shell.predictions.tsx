import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Database,
  FileSpreadsheet,
  Sparkles,
  TrendingUp,
  Lock,
  Sliders,
  RotateCcw,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ForecastChart } from "@/components/app/charts";
import { DatasetSelector, useActiveDataset } from "@/components/app/dataset-selector";
import {
  ChartSkeleton,
  EmptyState,
  PageHeader,
  Panel,
  StatusBadge,
  TableSkeleton,
} from "@/components/app/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  fmt,
  getForecast,
  getPredictions,
  getBillingStatus,
  getUserPreferences,
  queryKeys,
  runPredictionModel,
} from "@/services/analytics.service";
import { readDemoSession } from "@/lib/mock-auth";

export const Route = createFileRoute("/_shell/predictions")({
  head: () => ({
    meta: [
      { title: "Predictive Analytics — Lumen BI" },
      {
        name: "description",
        content: "Forecast sales and review scikit-learn model evaluation metrics.",
      },
      { property: "og:title", content: "Predictions — Lumen BI" },
      {
        property: "og:description",
        content: "Run sales forecasts and compare model performance across horizons.",
      },
    ],
  }),
  component: PredictionsPage,
});

const MODELS = [
  "Linear Regression",
  "Random Forest Regression",
  "Gradient Boosting Regressor",
] as const;

function PredictionsPage() {
  const queryClient = useQueryClient();
  const [horizon, setHorizon] = useState<7 | 30 | 90>(30);
  const [model, setModel] = useState<string>(MODELS[0]);
  const [executing, setExecuting] = useState(false);

  // What-If Scenario Simulator state
  const [priceAdjustmentPct, setPriceAdjustmentPct] = useState<number>(0);
  const [volumeShiftPct, setVolumeShiftPct] = useState<number>(0);

  const { datasets, activeDatasetId, setActiveDatasetId, isLoading: datasetsLoading } = useActiveDataset();

  // Subscription and user preferences sync
  const { data: billing } = useQuery({
    queryKey: ["billing-status"],
    queryFn: getBillingStatus,
    retry: false,
  });

  const { data: prefsData } = useQuery({
    queryKey: queryKeys.preferences,
    queryFn: getUserPreferences,
    retry: false,
  });

  const session = readDemoSession();
  const currentPlan = billing?.subscriptionPlan || billing?.plan || session.plan || "Free";
  const isEnterprisePlan = currentPlan === "Enterprise" || session.role === "Admin" || billing?.isUnlimited;
  const isProPlan = currentPlan === "Pro" || isEnterprisePlan;
  const isFreePlan = !isProPlan;

  useEffect(() => {
    if (prefsData?.preferences) {
      if (prefsData.preferences.defaultHorizon) {
        setHorizon(Number(prefsData.preferences.defaultHorizon) as 7 | 30 | 90);
      }
      if (prefsData.preferences.defaultModel) {
        setModel(prefsData.preferences.defaultModel);
      }
    }
  }, [prefsData]);

  const isGradientBoosting = model.toLowerCase().includes("gradient");
  const isRandomForest = model.toLowerCase().includes("random");
  const isModelLocked =
    (isRandomForest && isFreePlan) ||
    (isGradientBoosting && !isEnterprisePlan);

  const requiredPlanForModel = isGradientBoosting ? "Enterprise" : "Pro";

  const forecast = useQuery({
    queryKey: queryKeys.forecast(horizon, activeDatasetId, model),
    queryFn: () => getForecast(horizon, activeDatasetId, model),
    enabled: Boolean(activeDatasetId),
  });

  const runs = useQuery({
    queryKey: queryKeys.predictions,
    queryFn: getPredictions,
  });

  const runDetails = forecast.data?.run;
  const metrics = runDetails?.sampleMetrics;

  const handleRunPrediction = async () => {
    if (!activeDatasetId) {
      toast.error("Please upload or select a dataset first.");
      return;
    }

    if (isModelLocked) {
      toast.error(
        `${model} is locked on your current plan. Upgrade to ${requiredPlanForModel} in Settings.`
      );
      return;
    }

    setExecuting(true);
    try {
      const res = await runPredictionModel(activeDatasetId, model, "sales");
      const r2Val =
        res?.prediction?.evaluationMetrics?.r2Score ??
        res?.prediction?.metrics?.r2Score ??
        res?.metrics?.r2Score;

      const createdPredId = res?.prediction?._id || res?.prediction?.id;
      if (createdPredId && typeof window !== "undefined") {
        window.localStorage.setItem("lumen_active_prediction_id", String(createdPredId));
      }

      toast.success(
        `${model} trained successfully! ${typeof r2Val === "number" ? `R² = ${r2Val.toFixed(3)}` : ""}`,
        {
          description: "Scikit-learn model converged and forecast trajectory updated.",
        }
      );

      // Invalidate predictions across app so Reports, Dashboard, and Notifications update immediately
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.predictions }),
        queryClient.invalidateQueries({ queryKey: queryKeys.reports }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        forecast.refetch(),
        runs.refetch(),
      ]);
    } catch (err: any) {
      console.error("Prediction run error:", err);
      toast.error(err?.message || "Failed to execute predictive model. Ensure ML service is running.");
    } finally {
      setExecuting(false);
    }
  };

  const activeDataset = datasets.find((d) => d?.id === activeDatasetId) || datasets[0];

  // Dynamic calculations for What-If scenario simulator from actual ML forecast outputs
  const series = forecast.data?.series || [];
  const forecastPoints = series.filter(
    (p: any) =>
      (typeof p.forecast === "number" && !isNaN(p.forecast)) ||
      (typeof p.predicted === "number" && !isNaN(p.predicted))
  );

  const forecastSum = forecastPoints.reduce(
    (sum: number, pt: any) => sum + (pt.forecast ?? pt.predicted ?? 0),
    0
  );

  const historicalSum = series
    .filter((p: any) => typeof p.sales === "number" && !isNaN(p.sales))
    .reduce((sum: number, pt: any) => sum + (pt.sales ?? 0), 0);

  const activeDatasetRecords = activeDataset?.records || (activeDataset as any)?.rowCount || 0;

  const baselineRevenue =
    forecastSum > 0
      ? Math.round(forecastSum)
      : historicalSum > 0
      ? Math.round((historicalSum / (series.length || 1)) * horizon)
      : activeDatasetRecords > 0
      ? Math.round(activeDatasetRecords * 142.5)
      : 84000;

  const scenarioRevenue = baselineRevenue * (1 + priceAdjustmentPct / 100) * (1 + volumeShiftPct / 100);
  const netVariance = scenarioRevenue - baselineRevenue;
  const netVariancePct = baselineRevenue > 0 ? (netVariance / baselineRevenue) * 100 : 0;

  return (
    <>
      <PageHeader
        eyebrow="Forecasting Engine"
        title="Predictive Analytics"
        description="Select an active dataset, execute scikit-learn models (Linear Regression / Random Forest / Gradient Boosting), and evaluate forecast curves against historical baselines."
      >
        <DatasetSelector />
      </PageHeader>

      {datasets.length === 0 && !datasetsLoading ? (
        <EmptyState
          icon={Database}
          title="No datasets available for forecasting"
          description="Upload a sales CSV dataset in Data Management first before executing predictive models."
          action={
            <Button asChild>
              <Link to="/data">Go to Data Management</Link>
            </Button>
          }
        />
      ) : (
        <Panel title="Execute Predictive Model" description="Live training via Python scikit-learn microservice">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Dataset Target</p>
              <Select
                value={activeDatasetId}
                onValueChange={(val) => setActiveDatasetId(val)}
              >
                <SelectTrigger aria-label="Select dataset">
                  <SelectValue placeholder="Select dataset">
                    {activeDataset?.name
                      ? `${activeDataset.name} (${fmt.number(activeDataset.records || 0)} rows)`
                      : "Select dataset"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(datasets ?? []).map((d: any) => (
                    <SelectItem key={String(d?.id)} value={String(d?.id)}>
                      {d?.name || d?.fileName || "Dataset"} ({fmt.number(d?.records || d?.rowCount || 0)} rows)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Algorithm</p>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger aria-label="Select algorithm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Linear Regression">
                    Linear Regression
                  </SelectItem>
                  <SelectItem value="Random Forest Regression">
                    <div className="flex items-center gap-2">
                      <span>Random Forest Regression</span>
                      {isFreePlan ? (
                        <Badge variant="outline" className="text-[9px] border-primary/40 text-primary gap-0.5 px-1 py-0">
                          <Lock className="size-2.5" /> PRO
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[9px] px-1 py-0">PRO</Badge>
                      )}
                    </div>
                  </SelectItem>
                  <SelectItem value="Gradient Boosting Regressor">
                    <div className="flex items-center gap-2">
                      <span>Gradient Boosting Regressor</span>
                      {!isEnterprisePlan ? (
                        <Badge variant="outline" className="text-[9px] border-amber-500/40 text-amber-500 gap-0.5 px-1 py-0">
                          <Lock className="size-2.5" /> ENTERPRISE
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[9px] px-1 py-0 text-amber-500">ENTERPRISE</Badge>
                      )}
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Forecast Horizon</p>
              <Select
                value={String(horizon)}
                onValueChange={(v) => setHorizon(Number(v) as 7 | 30 | 90)}
              >
                <SelectTrigger aria-label="Select horizon">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Next 7 days</SelectItem>
                  <SelectItem value="30">Next 30 days</SelectItem>
                  <SelectItem value="90">Next 90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                className="w-full"
                onClick={handleRunPrediction}
                disabled={executing || forecast.isFetching || !activeDatasetId || isModelLocked}
              >
                {executing ? "Training Model…" : isModelLocked ? `${requiredPlanForModel} Plan Required` : "Run ML Prediction"}
              </Button>
            </div>
          </div>

          {/* Locked Model Notification Banner */}
          {isModelLocked && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm">
              <div className="flex items-center gap-2.5">
                <Lock className="size-4 text-primary shrink-0" />
                <div>
                  <p className="font-semibold text-foreground text-xs">
                    {model} requires {requiredPlanForModel} Plan
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {model === "Gradient Boosting Regressor"
                      ? "Gradient Boosting Regressor provides state-of-the-art ensemble boosting for complex non-linear trends, reserved for Enterprise tier."
                      : "Ensemble bagging algorithms require higher compute allocations. Upgrade to Pro for unlimited ensemble models."}
                  </p>
                </div>
              </div>
              <Button size="sm" asChild className="shrink-0 text-xs">
                <Link to="/settings">
                  <Zap className="mr-1 size-3" /> Upgrade to {requiredPlanForModel}
                </Link>
              </Button>
            </div>
          )}
        </Panel>
      )}

      <Panel
        title={`${horizon}-Day Forecast Trajectory`}
        description={
          runDetails
            ? `Historical actuals vs ${model} predicted values for ${runDetails.datasetName}`
            : `Run a model execution above to generate the ${horizon}-day trajectory`
        }
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">
              {model}
            </Badge>
            <Badge variant="outline">Port 8000 (Python ML)</Badge>
          </div>
        }
      >
        {forecast.isLoading ? (
          <ChartSkeleton height={340} />
        ) : (forecast.data?.series && forecast.data.series.length > 0) ? (
          <ForecastChart data={forecast.data.series} height={340} />
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
            <TrendingUp className="mb-2 size-8 text-primary/60" />
            <p className="text-sm font-medium text-foreground">No Forecast Model Executed Yet</p>
            <p className="mt-1 max-w-md text-xs">
              Select your algorithm above and click &quot;Run ML Prediction&quot; to execute scikit-learn models on your active dataset.
            </p>
          </div>
        )}
      </Panel>

      {/* ─── Interactive "What-If" Scenario Simulator ─── */}
      <Panel
        title="Interactive &quot;What-If&quot; Scenario Simulator"
        description={`Simulate pricing power and volume shifts against the baseline ${horizon}-day forecast`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1 text-xs">
              <Sliders className="size-3 text-primary" /> Dynamic Simulation Engine
            </Badge>
            {(priceAdjustmentPct !== 0 || volumeShiftPct !== 0) && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setPriceAdjustmentPct(0);
                  setVolumeShiftPct(0);
                }}
              >
                <RotateCcw className="mr-1 size-3" /> Reset
              </Button>
            )}
          </div>
        }
      >
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Price Adjustment Slider */}
            <div className="space-y-2 rounded-xl border border-border bg-elevated/40 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-semibold text-foreground">
                    Price Adjustment %
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Simulate price increase or margin discounts (-30% to +30%)
                  </p>
                </div>
                <Badge
                  variant={priceAdjustmentPct > 0 ? "default" : priceAdjustmentPct < 0 ? "destructive" : "secondary"}
                  className="font-mono text-xs"
                >
                  {priceAdjustmentPct > 0 ? `+${priceAdjustmentPct}%` : `${priceAdjustmentPct}%`}
                </Badge>
              </div>
              <input
                type="range"
                min="-30"
                max="30"
                step="1"
                value={priceAdjustmentPct}
                onChange={(e) => setPriceAdjustmentPct(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
                aria-label="Price adjustment slider"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>-30% (Deep Discount)</span>
                <span>0% (Status Quo)</span>
                <span>+30% (Premium Pricing)</span>
              </div>
            </div>

            {/* Demand / Volume Shift Slider */}
            <div className="space-y-2 rounded-xl border border-border bg-elevated/40 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-semibold text-foreground">
                    Demand / Volume Shift %
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Simulate footfall expansion or market contraction (-30% to +30%)
                  </p>
                </div>
                <Badge
                  variant={volumeShiftPct > 0 ? "default" : volumeShiftPct < 0 ? "destructive" : "secondary"}
                  className="font-mono text-xs"
                >
                  {volumeShiftPct > 0 ? `+${volumeShiftPct}%` : `${volumeShiftPct}%`}
                </Badge>
              </div>
              <input
                type="range"
                min="-30"
                max="30"
                step="1"
                value={volumeShiftPct}
                onChange={(e) => setVolumeShiftPct(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
                aria-label="Volume shift slider"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>-30% (Slump)</span>
                <span>0% (Baseline Target)</span>
                <span>+30% (Demand Surge)</span>
              </div>
            </div>
          </div>

          {/* Quick Scenario Preset Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Quick Scenarios:</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setPriceAdjustmentPct(5);
                setVolumeShiftPct(0);
              }}
            >
              +5% Price (No churn)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setPriceAdjustmentPct(-10);
                setVolumeShiftPct(15);
              }}
            >
              Discount Elasticity (-10% P, +15% V)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setPriceAdjustmentPct(10);
                setVolumeShiftPct(10);
              }}
            >
              Bull Market (+10% P, +10% V)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setPriceAdjustmentPct(-15);
                setVolumeShiftPct(-10);
              }}
            >
              Recession Stress Test (-15% P, -10% V)
            </Button>
          </div>

          {/* Real-time Scenario Impact Output Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="surface p-4 border border-border">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Baseline Projected Revenue
              </p>
              <p className="num mt-1.5 text-2xl font-bold text-foreground">
                {fmt.currency(baselineRevenue)}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Unmodified ML forecast for {horizon} days
              </p>
            </div>

            <div className="surface p-4 border border-border">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Scenario Projected Revenue
              </p>
              <p
                className={`num mt-1.5 text-2xl font-bold ${
                  netVariance > 0
                    ? "text-emerald-500"
                    : netVariance < 0
                    ? "text-rose-500"
                    : "text-foreground"
                }`}
              >
                {fmt.currency(scenarioRevenue)}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Price ({priceAdjustmentPct > 0 ? `+${priceAdjustmentPct}%` : `${priceAdjustmentPct}%`}) × Vol ({volumeShiftPct > 0 ? `+${volumeShiftPct}%` : `${volumeShiftPct}%`})
              </p>
            </div>

            <div
              className={`p-4 rounded-xl border ${
                netVariance > 0
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                  : netVariance < 0
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-500"
                  : "border-border bg-elevated/40 text-foreground"
              }`}
            >
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Simulated Net Variance
              </p>
              <div className="mt-1.5 flex items-center gap-1.5">
                {netVariance > 0 ? (
                  <ArrowUpRight className="size-5 shrink-0" />
                ) : netVariance < 0 ? (
                  <ArrowDownRight className="size-5 shrink-0" />
                ) : null}
                <span className="num text-2xl font-bold">
                  {netVariance > 0 ? `+${fmt.currency(netVariance)}` : fmt.currency(netVariance)}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-medium">
                {netVariancePct > 0 ? `+${netVariancePct.toFixed(1)}%` : `${netVariancePct.toFixed(1)}%`} variance from model baseline
              </p>
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        {[
          {
            label: "MAE (Mean Absolute Error)",
            value: metrics && typeof metrics.mae === "number" ? fmt.number(metrics.mae) : "—",
            hint: "Average magnitude of forecast error deviations in sales units",
          },
          {
            label: "RMSE (Root Mean Squared Error)",
            value: metrics && typeof metrics.rmse === "number" ? fmt.number(metrics.rmse) : "—",
            hint: "Heavily penalizes large variance anomalies and outlier swings",
          },
          {
            label: "R² (Coefficient of Determination)",
            value:
              metrics && typeof metrics.r2 === "number" ? metrics.r2.toFixed(3) : "—",
            hint: "Proportion of commercial sales variance explained by the trained model",
          },
        ].map((m) => (
          <div key={m.label} className="surface p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
              {m.label}
            </p>
            <p className="num mt-2 text-2xl font-semibold text-foreground">{m.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{m.hint}</p>
          </div>
        ))}
      </div>

      <Panel title="Prediction History" description="Historical model executions stored in MongoDB Atlas">
        {runs.isLoading ? (
          <TableSkeleton rows={4} />
        ) : (runs.data ?? []).length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No prediction runs yet"
            description="Select an algorithm above and click Run ML Prediction to generate your first forecast run."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Run ID</TableHead>
                <TableHead>Dataset</TableHead>
                <TableHead>Model</TableHead>
                <TableHead className="text-right">R² Score</TableHead>
                <TableHead className="text-right">Projected Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(runs.data ?? []).map((r: any) => (
                <TableRow key={String(r?.id || r?._id)}>
                  <TableCell className="num text-sm font-medium text-foreground">
                    {String(r?.id || r?._id || "run").slice(-8)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {r?.datasetName || "Sales Dataset"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r?.model || r?.modelName}</TableCell>
                  <TableCell className="num text-right font-medium text-primary">
                    {r?.sampleMetrics?.r2 !== undefined && r?.sampleMetrics?.r2 !== null
                      ? Number(r.sampleMetrics.r2).toFixed(3)
                      : r?.r2Score
                      ? Number(r.r2Score).toFixed(3)
                      : "—"}
                  </TableCell>
                  <TableCell className="num text-right">
                    {r?.projectedTotal > 0 ? fmt.currency(r.projectedTotal) : "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={r?.status || "completed"} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {fmt.dateTime(r?.createdAt || new Date().toISOString())}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
