import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { fmt } from "@/services/analytics.service";
import type { CategorySlice, SeriesPoint } from "@/types";

/**
 * Chart wrappers. Colours always come from the design-system chart tokens
 * (`--chart-1..5`) so light/dark mode stay consistent.
 */

const AXIS = "var(--muted-foreground)";
const GRID = "var(--border)";

const tooltipStyle = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "12px",
  color: "var(--popover-foreground)",
  fontSize: 12,
  boxShadow: "var(--shadow-card)",
} as const;

function axisProps() {
  return {
    stroke: AXIS,
    tick: { fill: AXIS, fontSize: 11 },
    tickLine: false,
    axisLine: false,
  } as const;
}

export function TrendAreaChart({
  data = [],
  height = 300,
  metric = "sales",
}: {
  data: SeriesPoint[];
  height?: number;
  metric?: "sales" | "revenue" | "orders" | "profit";
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data ?? []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="fillMetric" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="date" {...axisProps()} minTickGap={24} />
        <YAxis {...axisProps()} width={56} tickFormatter={(v) => fmt.number(Number(v), true)} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number | string) =>
            metric === "orders" ? fmt.number(Number(v)) : fmt.currency(Number(v))
          }
        />
        <Area
          type="monotone"
          dataKey={metric}
          stroke="var(--chart-1)"
          strokeWidth={2}
          fill="url(#fillMetric)"
          connectNulls
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ForecastChart({ data = [], height = 340 }: { data: SeriesPoint[]; height?: number }) {
  // Ensure data is sanitized so Recharts never encounters undefined / NaN or empty array collapse
  const sanitized = (data || []).map((pt, idx) => ({
    date: pt.date || `Day ${idx + 1}`,
    sales: typeof pt.sales === "number" && !isNaN(pt.sales) ? pt.sales : null,
    forecast: typeof pt.forecast === "number" && !isNaN(pt.forecast)
      ? pt.forecast
      : typeof (pt as any).predicted === "number" && !isNaN((pt as any).predicted)
      ? (pt as any).predicted
      : null,
    lower: typeof pt.lower === "number" && !isNaN(pt.lower) ? pt.lower : null,
    upper: typeof pt.upper === "number" && !isNaN(pt.upper) ? pt.upper : null,
  }));

  if (sanitized.length === 0) {
    return (
      <div className="flex h-72 w-full items-center justify-center rounded-xl border border-dashed border-border/70 text-xs text-muted-foreground">
        No forecast trajectory points available. Execute a model to view predicted trajectory.
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height, minHeight: height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={sanitized} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
          <defs>
            <linearGradient id="fillBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.03} />
            </linearGradient>
            <linearGradient id="fillActual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.15} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="date" {...axisProps()} minTickGap={28} />
          <YAxis {...axisProps()} width={64} tickFormatter={(v) => fmt.number(Number(v), true)} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v: any, name: any) => {
              if (v === null || v === undefined || isNaN(Number(v))) return ["—", String(name)];
              return [fmt.currency(Number(v)), String(name)];
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: AXIS, paddingTop: 10 }} />
          <Area
            name="Upper bound (90% CI)"
            type="monotone"
            dataKey="upper"
            stroke="none"
            fill="url(#fillBand)"
            connectNulls
          />
          <Area
            name="Lower bound (90% CI)"
            type="monotone"
            dataKey="lower"
            stroke="none"
            fill="var(--background)"
            fillOpacity={0.92}
            connectNulls
          />
          <Line
            name="Actual sales"
            type="monotone"
            dataKey="sales"
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            dot={{ r: 2.5, fill: "var(--chart-1)" }}
            activeDot={{ r: 5 }}
            connectNulls
          />
          <Line
            name="Forecast trajectory"
            type="monotone"
            dataKey="forecast"
            stroke="var(--chart-2)"
            strokeWidth={2.5}
            strokeDasharray="6 4"
            dot={{ r: 2.5, fill: "var(--chart-2)" }}
            activeDot={{ r: 5 }}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonLineChart({
  data = [],
  height = 300,
}: {
  data: SeriesPoint[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data ?? []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="date" {...axisProps()} minTickGap={28} />
        <YAxis {...axisProps()} width={56} tickFormatter={(v) => fmt.number(Number(v), true)} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number | string, name) => [
            name === "Orders" ? fmt.number(Number(v)) : fmt.currency(Number(v)),
            String(name),
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: AXIS }} />
        <Line name="Revenue" type="monotone" dataKey="revenue" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
        <Line name="Profit" type="monotone" dataKey="profit" stroke="var(--chart-3)" strokeWidth={2} dot={false} />
        <Line name="Orders" type="monotone" dataKey="orders" stroke="var(--chart-5)" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CategoryBarChart({
  data = [],
  height = 300,
}: {
  data: { name: string; value: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data ?? []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="name" {...axisProps()} interval={0} height={48} tickMargin={8} />
        <YAxis {...axisProps()} width={56} tickFormatter={(v) => fmt.number(Number(v), true)} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number | string) => fmt.currency(Number(v))}
          cursor={{ fill: "var(--muted)", opacity: 0.4 }}
        />
        <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="var(--chart-1)" />
      </BarChart>
    </ResponsiveContainer>
  );
}

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export function SharePieChart({
  data = [],
  height = 300,
}: {
  data: CategorySlice[];
  height?: number;
}) {
  const safeData = data ?? [];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number | string) => fmt.currency(Number(v))} />
        <Legend wrapperStyle={{ fontSize: 12, color: AXIS }} />
        <Pie data={safeData} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="80%" paddingAngle={3}>
          {safeData.map((entry, i) => (
            <Cell key={entry.name || i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="var(--card)" />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}
