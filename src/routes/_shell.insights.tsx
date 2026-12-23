import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, Sparkles, Zap } from "lucide-react";
import { useState } from "react";

import { EmptyState, PageHeader, Panel, TableSkeleton } from "@/components/app/primitives";
import { DatasetSelector, useActiveDataset } from "@/components/app/dataset-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getInsights, queryKeys } from "@/services/analytics.service";
import type { Insight } from "@/types";

export const Route = createFileRoute("/_shell/insights")({
  head: () => ({
    meta: [
      { title: "AI Insights — Lumen BI" },
      {
        name: "description",
        content: "Smart insights and anomaly detection powered by Google Gemini and Groq.",
      },
      { property: "og:title", content: "AI Insights — Lumen BI" },
      {
        property: "og:description",
        content: "High-level strategic recommendations and operational anomaly warnings.",
      },
    ],
  }),
  component: InsightsPage,
});

const TONE_STYLES: Record<Insight["tone"], string> = {
  positive: "border-success/30 bg-success/[0.07]",
  neutral: "border-border bg-elevated/50",
  risk: "border-destructive/30 bg-destructive/[0.06]",
  opportunity: "border-forecast/30 bg-forecast/[0.07]",
};

const FILTERS = ["all", "key", "trend", "opportunity", "risk"] as const;

function InsightsPage() {
  const { activeDatasetId } = useActiveDataset();
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.insights(activeDatasetId),
    queryFn: () => getInsights(activeDatasetId),
  });
  const [filter, setFilter] = useState<string>("all");

  const insights = (data?.insights ?? []).filter(
    (i: Insight) => filter === "all" || i.category === filter
  );

  return (
    <>
      <PageHeader
        eyebrow="Intelligence"
        title="AI Insights & Anomaly Detection"
        description="Strategic observations synthesized by Gemini API and real-time operational alerts by Groq."
      >
        <DatasetSelector />
        <Button variant="outline" size="sm" asChild>
          <Link to="/reports">
            <Sparkles className="mr-1.5 size-4 text-primary" /> Generate New AI Report
          </Link>
        </Button>
      </PageHeader>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          {FILTERS.map((f) => (
            <TabsTrigger key={f} value={f} className="capitalize">
              {f === "all" ? "All" : f}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : insights.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No AI strategic insights generated yet"
          description="Execute predictive models and generate AI reports to synthesize commercial growth guidance and Groq anomaly scans."
          action={
            <Button asChild>
              <Link to="/reports">
                <Sparkles className="mr-1.5 size-4" /> Go to AI Reports
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {insights.map((i: Insight) => (
            <Card key={i.id} className={`gap-0 py-0 ${TONE_STYLES[i.tone]}`}>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-foreground">{i.title}</h3>
                  <Badge variant="outline" className="shrink-0 capitalize">
                    {i.signal} signal
                  </Badge>
                </div>
                <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {i.body}
                </div>
                <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {i.category}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {insights.length > 0 && (
        <Panel title="Recommended Strategic Actions" description="Prioritized SME operational initiatives">
          {isLoading || !data ? (
            <TableSkeleton rows={5} />
          ) : (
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
                      {r.priority} priority
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-sm text-muted-foreground">{r.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  );
}
