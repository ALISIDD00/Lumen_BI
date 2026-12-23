import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatKpi } from "@/services/analytics.service";
import type { Kpi } from "@/types";

/* ------------------------------------------------------------------ */
/* Page header                                                         */
/* ------------------------------------------------------------------ */

export function PageHeader({
  title,
  description,
  children,
  eyebrow,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-semibold text-foreground md:text-[1.75rem]">{title}</h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section / card wrappers                                             */
/* ------------------------------------------------------------------ */

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  footer,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <Card className={cn("gap-0 overflow-hidden py-0 shadow-[var(--shadow-card)]", className)}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {description ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className="p-5">{children}</div>
      {footer ? (
        <div className="border-t border-border bg-elevated/60 px-5 py-3 text-xs text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Delta / trend                                                       */
/* ------------------------------------------------------------------ */

// export function Delta({ value, className }: { value: number; className?: string }) {
//   const dir = value > 0.05 ? "up" : value < -0.05 ? "down" : "flat";
//   const Icon = dir === "up" ? ArrowUpRight : dir === "down" ? ArrowDownRight : Minus;
//   return (
//     <span
//       className={cn(
//         "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
//         dir === "up" && "bg-success/12 text-success",
//         dir === "down" && "bg-destructive/12 text-destructive",
//         dir === "flat" && "bg-muted text-muted-foreground",
//         className,
//       )}
//     >
//       <Icon className="size-3.5" aria-hidden />
//       {value > 0 ? "+" : ""}
//       {value.toFixed(1)}%
//     </span>
//   );
// }
export function Delta({ value }: { value?: number | string }) {
  if (value === undefined || value === null) return null;
  
  // If value is already a formatted string like "+12.4%" or "12%", render it safely
  if (typeof value === 'string') {
    return <span className="text-xs font-medium">{value}</span>;
  }

  // If value is a raw number, safely format it with .toFixed()
  const num = Number(value) || 0;
  return (
    <span className={`text-xs font-medium ${num >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
      {num > 0 ? "+" : ""}{num.toFixed(1)}%
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* KPI card                                                            */
/* ------------------------------------------------------------------ */

export function KpiCard({ kpi, icon: Icon }: { kpi: Kpi; icon?: LucideIcon }) {
  const isForecast = kpi.kind === "forecast";
  return (
    <Card
      className={cn(
        "group gap-0 py-0 shadow-[var(--shadow-card)] transition-colors hover:border-primary/40",
        isForecast && "border-forecast/35 bg-forecast/[0.06]",
      )}
    >
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            {kpi.label}
          </p>
          {Icon ? (
            <span
              className={cn(
                "grid size-8 place-items-center rounded-lg border border-border bg-elevated text-muted-foreground transition-colors group-hover:text-primary",
                isForecast && "text-forecast group-hover:text-forecast",
              )}
            >
              <Icon className="size-4" aria-hidden />
            </span>
          ) : null}
        </div>
        <p className="num mt-3 text-2xl font-semibold text-foreground">
          {formatKpi(kpi.value, kpi.format)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Delta value={kpi.changePct} />
          <span className="text-xs text-muted-foreground">{kpi.comparisonLabel}</span>
        </div>
        {kpi.hint ? (
          <p
            className={cn(
              "mt-3 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug",
              isForecast
                ? "border border-forecast/30 bg-forecast/10 text-foreground/80"
                : "border border-border/60 bg-muted/40 text-muted-foreground",
            )}
          >
            {kpi.hint}
          </p>
        ) : null}
      </div>
    </Card>
  );
}

export function KpiSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="gap-0 py-0">
          <div className="space-y-3 p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-40" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 280 }: { height?: number }) {
  return <Skeleton className="w-full rounded-xl" style={{ height }} />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Status badge                                                        */
/* ------------------------------------------------------------------ */

const STATUS_STYLES: Record<string, string> = {
  ready: "bg-success/12 text-success border-success/30",
  processed: "bg-success/12 text-success border-success/30",
  completed: "bg-success/12 text-success border-success/30",
  active: "bg-success/12 text-success border-success/30",
  operational: "bg-success/12 text-success border-success/30",
  processing: "bg-info/12 text-info border-info/30",
  generating: "bg-info/12 text-info border-info/30",
  uploaded: "bg-info/12 text-info border-info/30",
  invited: "bg-info/12 text-info border-info/30",
  "needs-review": "bg-warning/14 text-warning border-warning/30",
  warning: "bg-warning/14 text-warning border-warning/30",
  error: "bg-destructive/12 text-destructive border-destructive/30",
  failed: "bg-destructive/12 text-destructive border-destructive/30",
  suspended: "bg-destructive/12 text-destructive border-destructive/30",
  info: "bg-muted text-muted-foreground border-border",
};

const STATUS_LABELS: Record<string, string> = {
  ready: "Ready",
  processed: "Processed",
  "needs-review": "Needs review",
  processing: "Processing",
  uploaded: "Uploaded",
  error: "Error",
  completed: "Completed",
  failed: "Failed",
  generating: "Generating",
  active: "Active",
  invited: "Invited",
  suspended: "Suspended",
  operational: "Operational",
};

export function StatusBadge({ status = "ready" }: { status?: string }) {
  const normalized = (status || "ready").toLowerCase().trim();
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-medium capitalize",
        STATUS_STYLES[normalized] ?? STATUS_STYLES["info"]
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {STATUS_LABELS[normalized] ?? status}
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Empty & error states                                                */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-elevated/40 px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-xl border border-border bg-card text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function DemoNotice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-forecast/30 bg-forecast/[0.08] px-4 py-3 text-xs leading-relaxed text-foreground/85",
        className,
      )}
    >
      <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-forecast" aria-hidden />
      <span>{children}</span>
    </div>
  );
}
