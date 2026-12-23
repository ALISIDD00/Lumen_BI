import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Database } from "lucide-react";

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
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmt, getDataset, queryKeys } from "@/services/analytics.service";

export const Route = createFileRoute("/_shell/data/$datasetId")({
  head: () => ({
    meta: [
      { title: "Dataset details — Lumen BI" },
      {
        name: "description",
        content: "Column types, data quality checks and a row preview for the selected dataset.",
      },
    ],
  }),
  component: DatasetDetailPage,
});

function DatasetDetailPage() {
  const { datasetId } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.dataset(datasetId),
    queryFn: () => getDataset(datasetId),
  });

  const dataset = data?.dataset ?? null;

  if (!isLoading && !dataset) {
    return (
      <>
        <PageHeader title="Dataset not found" />
        <EmptyState
          icon={Database}
          title="We couldn't find that dataset"
          description="It may have been removed from the workspace, or the link is out of date."
          action={
            <Button asChild>
              <Link to="/data">Back to data</Link>
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Dataset"
        title={dataset?.name ?? "Loading…"}
        description={
          dataset
            ? `Uploaded ${fmt.dateTime(dataset.uploadedAt)} by ${dataset.owner}`
            : "Fetching dataset details."
        }
      >
        <Button variant="outline" asChild>
          <Link to="/data">
            <ArrowLeft className="size-4" /> All datasets
          </Link>
        </Button>
        <Button asChild>
          <Link to="/predictions">Use for prediction</Link>
        </Button>
      </PageHeader>

      {isLoading || !dataset ? (
        <ChartSkeleton height={160} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Records", value: fmt.number(dataset.quality.records) },
            { label: "Columns", value: String(dataset.quality.columns) },
            { label: "Missing values", value: fmt.number(dataset.quality.missingValues) },
            { label: "Duplicate rows", value: fmt.number(dataset.quality.duplicates) },
          ].map((s) => (
            <div key={s.label} className="surface p-5">
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                {s.label}
              </p>
              <p className="num mt-2 text-2xl font-semibold text-foreground">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Panel
          title="Quality score"
          description="Computed from missing, duplicate and invalid values"
          actions={dataset ? <StatusBadge status={dataset.status} /> : null}
        >
          {isLoading || !dataset ? (
            <TableSkeleton rows={3} />
          ) : (
            <>
              <div className="flex items-end justify-between">
                <p className="num text-4xl font-semibold text-foreground">{dataset.qualityScore}%</p>
                <Badge variant="outline" className="capitalize">
                  {dataset.source.toUpperCase()}
                </Badge>
              </div>
              <Progress value={dataset.qualityScore} className="mt-4 h-2" />
              <ul className="mt-5 space-y-2">
                {dataset.quality.warnings.length === 0 ? (
                  <li className="text-sm text-muted-foreground">No schema warnings raised.</li>
                ) : (
                  dataset.quality.warnings.map((w: string) => (
                    <li
                      key={w}
                      className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] p-3 text-xs leading-relaxed text-foreground/85"
                    >
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
                      {w}
                    </li>
                  ))
                )}
              </ul>
            </>
          )}
        </Panel>

        <Panel title="Detected columns" description="Types are inferred on upload">
          {isLoading || !data ? (
            <TableSkeleton rows={6} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Column</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Missing</TableHead>
                  <TableHead>Sample</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.preview?.columns ?? []).map((c: any) => (
                  <TableRow key={c.name}>
                    <TableCell className="num text-sm text-foreground">{c.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {c.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="num text-right text-sm text-muted-foreground">
                      {c.missingPct}%
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{c.sample}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>

      <Panel title="Row preview" description="First rows as parsed from the file">
        {isLoading || !data ? (
          <TableSkeleton rows={6} />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {(data?.preview?.columns ?? []).map((c: any) => (
                    <TableHead key={c.name} className="whitespace-nowrap">
                      {c.name}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.preview?.rows ?? []).map((row: any, i: number) => (
                  <TableRow key={i}>
                    {(data?.preview?.columns ?? []).map((c: any) => (
                      <TableCell key={c.name} className="num whitespace-nowrap text-sm">
                        {String(row[c.name] ?? "—")}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>
    </>
  );
}