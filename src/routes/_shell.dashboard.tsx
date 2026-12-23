import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeDollarSign,
  Boxes,
  Database,
  LineChart,
  Receipt,
  ShoppingCart,
  TrendingUp,
  UploadCloud,
  Users,
  Wallet,
} from "lucide-react";
import { useState } from "react";

import { ForecastChart, SharePieChart, TrendAreaChart } from "@/components/app/charts";
import { DatasetSelector, useActiveDataset } from "@/components/app/dataset-selector";
import {
  ChartSkeleton,
  Delta,
  EmptyState,
  KpiCard,
  KpiSkeletonGrid,
  PageHeader,
  Panel,
  TableSkeleton,
} from "@/components/app/primitives";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { RANGE_LABELS } from "@/mock/business";
import { fmt, getDashboard, queryKeys } from "@/services/analytics.service";
import type { DateRangeKey } from "@/types";

export const Route = createFileRoute("/_shell/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Lumen BI" },
      {
        name: "description",
        content: "Revenue, orders, profit and forecast performance for your business at a glance.",
      },
      { property: "og:title", content: "Dashboard — Lumen BI" },
      {
        property: "og:description",
        content: "Your key sales metrics, trends and next-period forecast in one view.",
      },
    ],
  }),
  component: DashboardPage,
});

const KPI_ICONS_MAP: Record<string, any> = {
  rev: BadgeDollarSign,
  profit: Wallet,
  orders: ShoppingCart,
  aov: Receipt,
  growth: TrendingUp,
  prediction: LineChart,
  quality: Database,
};

function DashboardPage() {
  const [range, setRange] = useState<DateRangeKey>("30d");
  const { datasets, activeDatasetId, isLoading: datasetsLoading } = useActiveDataset();

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.dashboard(range, activeDatasetId),
    queryFn: () => getDashboard(range, activeDatasetId),
  });

  const isWorkspaceEmpty = !datasetsLoading && (datasets.length === 0 || data?.empty);

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Real-time sales metrics, historical performance, and predictive forecast from your uploaded dataset."
      >
        <DatasetSelector />
        <Select value={range} onValueChange={(v) => setRange(v as DateRangeKey)}>
          <SelectTrigger className="w-[170px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(RANGE_LABELS) as DateRangeKey[])
              .filter((k) => k !== "custom")
              .map((k) => (
                <SelectItem key={k} value={k}>
                  {RANGE_LABELS[k]}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <Button asChild>
          <Link to="/predictions">
            Run a prediction <ArrowRight className="size-4" />
          </Link>
        </Button>
      </PageHeader>

      {isWorkspaceEmpty ? (
        <EmptyState
          icon={Database}
          title="No business dataset uploaded yet"
          description="Upload your sales, revenue, or transaction CSV in the Data Management section to compute live KPIs, historical trends, and predictive forecasts."
          action={
            <Button asChild>
              <Link to="/data">
                <UploadCloud className="mr-1.5 size-4" /> Go to Data Management
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          {isLoading || !data ? (
            <KpiSkeletonGrid count={7} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {(data?.kpis ?? []).map((kpi: any) => {
                const Icon = KPI_ICONS_MAP[kpi.id] || BadgeDollarSign;
                if (kpi.id === "prediction" && (!kpi.hasPrediction || kpi.value === null)) {
                  return (
                    <Card
                      key={kpi.id}
                      className="group gap-0 py-0 border-dashed border-forecast/40 bg-forecast/[0.04] shadow-[var(--shadow-card)]"
                    >
                      <div className="flex flex-col justify-between h-full p-5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                            Predicted Sales
                          </p>
                          <span className="grid size-8 place-items-center rounded-lg border border-forecast/30 bg-forecast/10 text-forecast">
                            <LineChart className="size-4" aria-hidden />
                          </span>
                        </div>
                        <div className="my-2.5">
                          <p className="text-sm font-semibold text-foreground">No forecast run yet</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Train ML models on {data?.dataset?.name || "this dataset"} to project future revenue.
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full border-forecast/40 text-forecast hover:bg-forecast/10"
                          asChild
                        >
                          <Link to="/predictions">
                            Run ML Forecast <ArrowRight className="ml-1.5 size-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </Card>
                  );
                }
                return <KpiCard key={kpi.id} kpi={kpi} icon={Icon} />;
              })}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel
              className="lg:col-span-2"
              title="Sales trend"
              description={RANGE_LABELS[range]}
              actions={
                <Badge variant="outline" className="border-primary/40 text-primary">
                  {data?.dataset?.name || "Active CSV"}
                </Badge>
              }
            >
              {isLoading || !data ? (
                <ChartSkeleton height={300} />
              ) : (
                <TrendAreaChart data={data?.series || data?.trends || []} />
              )}
            </Panel>
            <Panel title="Revenue by category" description="Share of total revenue">
              {isLoading || !data ? (
                <ChartSkeleton height={300} />
              ) : (
                <SharePieChart data={data?.categories ?? []} height={300} />
              )}
            </Panel>
          </div>

          <Panel
            title={
              data?.predictionDetails
                ? `${data.predictionDetails.horizon}-day forecast projection`
                : "30-day forecast projection"
            }
            description={
              data?.predictionDetails
                ? `Predicted sales trajectory derived from ${data.predictionDetails.model} (R²: ${(data.predictionDetails.r2Score * 100).toFixed(1)}%)`
                : "Predicted sales trajectory derived from scikit-learn ML models"
            }
            actions={
              <Button variant="outline" size="sm" asChild>
                <Link to="/predictions">
                  {data?.forecast?.length ? "Open predictions" : "Run ML prediction"}
                </Link>
              </Button>
            }
          >
            {isLoading || !data ? (
              <ChartSkeleton height={320} />
            ) : data.forecast && data.forecast.length > 0 ? (
              <ForecastChart data={data.forecast} />
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                <LineChart className="mb-3 size-10 text-forecast/70" />
                <p className="text-sm font-semibold text-foreground">No prediction model executed yet for this dataset</p>
                <p className="mt-1 max-w-md text-xs text-muted-foreground">
                  Train a Linear Regression, Random Forest, or Gradient Boosting model to generate forward-looking sales trajectories and confidence intervals.
                </p>
                <Button className="mt-4" size="sm" asChild>
                  <Link to="/predictions">
                    Launch Model Training <ArrowRight className="ml-1.5 size-3.5" />
                  </Link>
                </Button>
              </div>
            )}
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Top products" description="Highest revenue records in dataset">
              {isLoading || !data ? (
                <TableSkeleton />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Units</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">Change</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data?.products ?? []).map((p: any) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <span className="block text-sm font-medium text-foreground">{p.name}</span>
                          <span className="text-xs text-muted-foreground">{p.category}</span>
                        </TableCell>
                        <TableCell className="num text-right">{fmt.number(p.unitsSold)}</TableCell>
                        <TableCell className="num text-right">{fmt.currency(p.revenue)}</TableCell>
                        <TableCell className="text-right">
                          <Delta value={p.changePct} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Panel>

            <Panel title="Regional performance" description="Revenue and orders by territory">
              {isLoading || !data ? (
                <TableSkeleton />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Region</TableHead>
                      <TableHead className="text-right">Orders</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">Change</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data?.regions ?? []).map((r: any) => (
                      <TableRow key={r.region}>
                        <TableCell className="text-sm font-medium text-foreground">{r.region}</TableCell>
                        <TableCell className="num text-right">{fmt.number(r.orders)}</TableCell>
                        <TableCell className="num text-right">{fmt.currency(r.revenue)}</TableCell>
                        <TableCell className="text-right">
                          <Delta value={r.changePct} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              title="Automated Observations"
              description="Real-time synthesized business indicators"
              actions={
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/insights">View all</Link>
                </Button>
              }
            >
              <ul className="space-y-3">
                {(data?.insights ?? []).map((i: any) => (
                  <li key={i.id} className="rounded-xl border border-border bg-elevated/50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="text-sm font-semibold text-foreground">{i.title}</h4>
                      <Badge variant="outline" className="shrink-0 capitalize">
                        {i.category}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{i.body}</p>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Recommended actions" description="Prioritised operational recommendations">
              <ul className="space-y-3">
                {(data?.recommendations ?? []).map((r: any) => (
                  <li key={r.id} className="rounded-xl border border-border bg-elevated/50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="text-sm font-semibold text-foreground">{r.title}</h4>
                      <Badge
                        variant="outline"
                        className={
                          r.priority === "high"
                            ? "border-destructive/30 bg-destructive/10 text-destructive"
                            : r.priority === "medium"
                              ? "border-warning/30 bg-warning/10 text-warning"
                              : ""
                        }
                      >
                        {r.priority}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </>
      )}

      <Panel title="Next step" className="border-forecast/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-forecast/12 text-forecast ring-1 ring-forecast/25">
              <LineChart className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">Forecast a longer horizon</p>
              <p className="text-sm text-muted-foreground">
                Compare 7, 30 and 90-day projections side by side with their accuracy metrics.
              </p>
            </div>
          </div>
          <Button asChild>
            <Link to="/predictions">Open predictions</Link>
          </Button>
        </div>
      </Panel>
    </>
  );
}
