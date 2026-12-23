import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Database, UploadCloud } from "lucide-react";
import { useState } from "react";

import {
  CategoryBarChart,
  ComparisonLineChart,
  SharePieChart,
  TrendAreaChart,
} from "@/components/app/charts";
import { DatasetSelector, useActiveDataset } from "@/components/app/dataset-selector";
import {
  ChartSkeleton,
  Delta,
  EmptyState,
  KpiSkeletonGrid,
  PageHeader,
  Panel,
  TableSkeleton,
} from "@/components/app/primitives";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CATEGORIES, RANGE_LABELS, REGIONS } from "@/mock/business";
import { fmt, formatKpi, getAnalytics, queryKeys } from "@/services/analytics.service";
import type { DateRangeKey } from "@/types";

export const Route = createFileRoute("/_shell/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — Lumen BI" },
      {
        name: "description",
        content:
          "Break sales down by product, category, region and customer segment across any period.",
      },
      { property: "og:title", content: "Analytics — Lumen BI" },
      {
        property: "og:description",
        content: "Deep-dive dashboards for products, categories, regions and segments.",
      },
    ],
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const [range, setRange] = useState<DateRangeKey>("30d");
  const [category, setCategory] = useState("all");
  const [region, setRegion] = useState("all");

  const { datasets, activeDatasetId, isLoading: datasetsLoading } = useActiveDataset();

  const query = useQuery({
    queryKey: queryKeys.analytics(range, category, region, activeDatasetId),
    queryFn: () => getAnalytics(range, category, region, activeDatasetId),
  });

  const data = query.data;
  const isLoading = query.isLoading || datasetsLoading;
  const isWorkspaceEmpty = !datasetsLoading && (datasets.length === 0 || data?.empty);

  // Dynamically derive available categories and regions from data
  const availableCategories = (data?.categories && data.categories.length > 0)
    ? data.categories.map((c: any) => ({ name: c.name }))
    : CATEGORIES;

  const availableRegions = (data?.regions && data.regions.length > 0)
    ? data.regions.map((r: any) => ({ region: r.region || r.name }))
    : REGIONS;

  return (
    <>
      <PageHeader
        eyebrow="Analysis"
        title="Analytics"
        description="Slice dynamic performance metrics by period, category, and regional territories."
      >
        <DatasetSelector />
        <Select value={range} onValueChange={(v) => setRange(v as DateRangeKey)}>
          <SelectTrigger className="w-[150px]">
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
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {availableCategories.map((c: any) => (
              <SelectItem key={c.name} value={c.name}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={region} onValueChange={setRegion}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Region" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All regions</SelectItem>
            {availableRegions.map((r: any) => (
              <SelectItem key={r.region} value={r.region}>
                {r.region}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          onClick={() => {
            setCategory("all");
            setRegion("all");
            setRange("30d");
          }}
        >
          Reset
        </Button>
      </PageHeader>

      {isWorkspaceEmpty ? (
        <EmptyState
          icon={Database}
          title="No analytics dataset uploaded yet"
          description="Upload a CSV dataset with sales, product, and territory columns to unlock breakdown analyses and interactive charts."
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
          {isLoading ? (
            <KpiSkeletonGrid count={4} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {(data?.kpis ?? []).map((kpi: any) => (
                <div key={kpi.id} className="surface p-5">
                  <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    {kpi.label}
                  </p>
                  <p className="num mt-2 text-2xl font-semibold text-foreground">
                    {kpi.formattedValue || formatKpi(kpi.value, kpi.format)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-emerald-500">
                    {kpi.change || (kpi.changePct ? `+${kpi.changePct}%` : kpi.comparisonLabel || "")}
                  </p>
                </div>
              ))}
            </div>
          )}

          <Tabs defaultValue="trends">
            <TabsList>
              <TabsTrigger value="trends">Trends</TabsTrigger>
              <TabsTrigger value="products">Products</TabsTrigger>
              <TabsTrigger value="regions">Regions</TabsTrigger>
              <TabsTrigger value="customers">Customers</TabsTrigger>
            </TabsList>

            <TabsContent value="trends" className="mt-4 space-y-4">
              <Panel title="Sales over time" description={RANGE_LABELS[range]}>
                {isLoading ? <ChartSkeleton height={300} /> : <TrendAreaChart data={data?.series ?? []} />}
              </Panel>
              <Panel title="Revenue, profit and orders" description="Compared across the same period">
                {isLoading ? (
                  <ChartSkeleton height={300} />
                ) : (
                  <ComparisonLineChart data={data?.series ?? []} />
                )}
              </Panel>
            </TabsContent>

            <TabsContent value="products" className="mt-4 space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Revenue by category" description="Absolute revenue">
                  {isLoading ? (
                    <ChartSkeleton height={300} />
                  ) : (
                    <CategoryBarChart data={data?.categories ?? []} />
                  )}
                </Panel>
                <Panel title="Category share" description="Percentage of total revenue">
                  {isLoading ? (
                    <ChartSkeleton height={300} />
                  ) : (
                    <SharePieChart data={data?.categories ?? []} />
                  )}
                </Panel>
              </div>
              <Panel title="Product performance" description="Filtered by the selections above">
                {isLoading ? (
                  <TableSkeleton rows={8} />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Units sold</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="text-right">Change</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data?.products ?? []).map((p: any) => (
                        <TableRow key={p.id}>
                          <TableCell className="text-sm font-medium text-foreground">{p.name}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{p.category}</TableCell>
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
            </TabsContent>

            <TabsContent value="regions" className="mt-4">
              <Panel title="Regional breakdown" description="Revenue, orders and growth by region">
                {isLoading ? (
                  <TableSkeleton rows={5} />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Region</TableHead>
                        <TableHead className="text-right">Orders</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="text-right">Avg order value</TableHead>
                        <TableHead className="text-right">Change</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data?.regions ?? []).map((r: any) => (
                        <TableRow key={r.region}>
                          <TableCell className="text-sm font-medium text-foreground">
                            {r.region}
                          </TableCell>
                          <TableCell className="num text-right">{fmt.number(r.orders)}</TableCell>
                          <TableCell className="num text-right">{fmt.currency(r.revenue)}</TableCell>
                          <TableCell className="num text-right">
                            {fmt.currency(r.orders ? Math.round(r.revenue / r.orders) : 0)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Delta value={r.changePct} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Panel>
            </TabsContent>

            <TabsContent value="customers" className="mt-4">
              <Panel title="Customer segments" description="Where revenue comes from">
                {isLoading ? (
                  <TableSkeleton rows={4} />
                ) : (
                  <ul className="space-y-4">
                    {(data?.segments ?? []).map((s: any) => (
                      <li key={s.segment} className="rounded-xl border border-border bg-elevated/50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">{s.segment}</p>
                          <p className="num text-sm text-muted-foreground">
                            {fmt.number(s.customers)} customers · {fmt.currency(s.avgOrderValue)} avg order
                          </p>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                          <Progress value={s.revenueShare} className="h-2" />
                          <span className="num w-12 text-right text-xs text-muted-foreground">
                            {s.revenueShare}%
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </TabsContent>
          </Tabs>
        </>
      )}
    </>
  );
}