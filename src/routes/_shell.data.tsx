import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  Database,
  FileSpreadsheet,
  UploadCloud,
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  PageHeader,
  Panel,
  StatusBadge,
  TableSkeleton,
} from "@/components/app/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiRequest } from "@/lib/api-client";
import { fmt, getDatasets, queryKeys, uploadDatasetFile } from "@/services/analytics.service";

export const Route = createFileRoute("/_shell/data")({
  head: () => ({
    meta: [
      { title: "Data Management — Lumen BI" },
      {
        name: "description",
        content: "Upload sales CSV files, review schema quality and manage datasets across your workspace.",
      },
    ],
  }),
  component: DataPage,
});

const PAGE_SIZE = 6;

function DataPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: queryKeys.datasets,
    queryFn: getDatasets,
  });

  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(0);
  const [lastUploaded, setLastUploaded] = useState<any>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const rawDatasets = data ?? [];
  const filteredDatasets = rawDatasets.filter((d: any) => {
    const name = d?.name || d?.fileName || d?.filename || "";
    return name.toLowerCase().includes(query.trim().toLowerCase());
  });

  const totalPages = Math.max(1, Math.ceil(filteredDatasets.length / PAGE_SIZE));
  const paginatedDatasets = filteredDatasets.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  async function handleFileUpload(file: File) {
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      toast.error("Only .csv files are supported for enterprise ingestion.");
      return;
    }

    setUploading(15);
    setLastUploaded(null);

    const progressInterval = setInterval(() => {
      setUploading((prev) => (prev < 85 ? prev + 15 : prev));
    }, 120);

    try {
      const res = await uploadDatasetFile(file);
      clearInterval(progressInterval);
      setUploading(100);

      const uploadedDataset = res?.dataset;
      const uploadedId = uploadedDataset?._id || uploadedDataset?.id;

      if (uploadedId && typeof window !== "undefined") {
        window.localStorage.setItem("lumen_active_dataset_id", String(uploadedId));
      }

      toast.success(`${file.name} successfully uploaded and saved to MongoDB Atlas!`, {
        description: `Quality Score: ${uploadedDataset?.qualityScore || 100}% | Status: Ready`,
      });

      setLastUploaded(uploadedDataset);

      // Instantly trigger a React Query cache refetch across the entire app
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.datasets }),
        queryClient.invalidateQueries({ queryKey: queryKeys.predictions }),
        queryClient.invalidateQueries({ queryKey: queryKeys.reports }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      ]);
      await refetch();
    } catch (err: any) {
      clearInterval(progressInterval);
      toast.error(`Upload failed: ${err.message || "Failed to process dataset"}`);
    } finally {
      setTimeout(() => setUploading(0), 1000);
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileUpload(file);
  };

  const handleDelete = async (datasetId: string, datasetName: string) => {
    if (!confirm(`Are you sure you want to delete dataset "${datasetName}"?`)) return;

    setDeletingId(datasetId);
    try {
      await apiRequest(`/api/datasets/${datasetId}`, { method: "DELETE" });
      toast.success(`Dataset "${datasetName}" deleted.`);

      // Clear active stored ID if it was the deleted one
      if (typeof window !== "undefined" && window.localStorage.getItem("lumen_active_dataset_id") === datasetId) {
        window.localStorage.removeItem("lumen_active_dataset_id");
      }

      await queryClient.invalidateQueries();
      await refetch();
    } catch (err: any) {
      toast.error(`Could not delete dataset: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Data Management"
        title="Datasets & Schema Management"
        description="Upload enterprise CSV files, review computed schema quality scores, and bridge data directly into predictive ML models."
      />

      <Panel title="Upload a Dataset" description="Strict MIME validation & automatic schema analysis enabled">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors ${
            isDragging
              ? "border-primary bg-primary/10"
              : "border-border bg-elevated/40 hover:border-primary/50"
          }`}
        >
          <label htmlFor="file" className="flex cursor-pointer flex-col items-center justify-center w-full">
            <span className="grid size-12 place-items-center rounded-xl border border-border bg-card text-primary shadow-sm">
              <UploadCloud className="size-6" aria-hidden />
            </span>
            <span className="mt-4 text-sm font-semibold text-foreground">
              Drag & drop a CSV file here, or click to browse
            </span>
            <span className="mt-1 text-xs text-muted-foreground">
              Supports standard retail, ERP, or CRM sales exports (e.g. date, amount, units, product).
            </span>
            <input
              id="file"
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFileUpload(f);
              }}
            />
          </label>
        </div>

        {uploading > 0 ? (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Streaming to MongoDB Atlas & computing schema quality…</span>
              <span className="num font-semibold text-primary">{uploading}%</span>
            </div>
            <Progress value={uploading} className="h-2" />
          </div>
        ) : null}

        {lastUploaded && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-foreground">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-700">
                  {lastUploaded.fileName || lastUploaded.filename || lastUploaded.originalName || "Dataset"} successfully processed
                </p>
                <p className="text-xs text-muted-foreground">
                  Records: <span className="font-medium text-foreground">{lastUploaded.rowCount || lastUploaded.records || 0}</span> | Columns: <span className="font-medium text-foreground">{lastUploaded.columnCount || lastUploaded.columns?.length || 0}</span> | Quality: <span className="font-medium text-foreground">{lastUploaded.qualityScore || 100}%</span> | Status: <span className="font-medium text-emerald-700">Ready</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-700 bg-emerald-500/5">
                Saved in Atlas
              </Badge>
              <Button size="sm" asChild>
                <Link to="/predictions">
                  <TrendingUp className="mr-1.5 size-3.5" /> Forecast with ML
                </Link>
              </Button>
            </div>
          </div>
        )}
      </Panel>

      <Panel
        title="Workspace Datasets"
        description={`${filteredDatasets.length} files available in your workspace`}
        actions={
          <Input
            placeholder="Search datasets…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 w-full sm:w-56"
            aria-label="Search datasets"
          />
        }
      >
        {isLoading ? (
          <TableSkeleton rows={5} />
        ) : filteredDatasets.length === 0 ? (
          <EmptyState
            icon={Database}
            title={query ? "No matching datasets" : "No datasets uploaded yet"}
            description={
              query
                ? "Try searching for a different file name, or clear the search filter."
                : "Upload your first sales or revenue CSV file above to enable machine learning forecasts."
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dataset</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead className="text-right">Records</TableHead>
                  <TableHead className="text-right">Quality</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedDatasets.map((d: any) => {
                  const datasetId = d.id || d._id;
                  const datasetName = d.name || d.fileName || d.filename || "Untitled Dataset";
                  const rowCount = d.records ?? d.rowCount ?? 0;
                  const qualityScore = d.qualityScore ?? 100;
                  const statusVal = d.status || "Ready";

                  return (
                    <TableRow key={String(datasetId)}>
                      <TableCell>
                        <span className="flex items-center gap-2.5">
                          <FileSpreadsheet className="size-4 shrink-0 text-primary" aria-hidden />
                          <span>
                            <span className="block text-sm font-medium text-foreground">{datasetName}</span>
                            <span className="text-xs text-muted-foreground">
                              {d.owner || "Workspace"} · {d.sizeKb || 12} KB
                            </span>
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {fmt.date(d.uploadedAt || d.createdAt)}
                      </TableCell>
                      <TableCell className="num text-right">{fmt.number(rowCount)}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="outline"
                          className={
                            qualityScore >= 90
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                              : qualityScore >= 60
                              ? "border-amber-500/30 bg-amber-500/10 text-amber-700"
                              : "border-destructive/30 bg-destructive/10 text-destructive"
                          }
                        >
                          {qualityScore}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={statusVal} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button variant="outline" size="sm" asChild>
                            <Link to="/data/$datasetId" params={{ datasetId: String(datasetId) }}>
                              Inspect
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => handleDelete(String(datasetId), datasetName)}
                            disabled={deletingId === String(datasetId)}
                            title="Delete dataset"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredDatasets.length)} of {filteredDatasets.length} datasets
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-7"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <span className="px-2 text-foreground font-medium">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-7"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Panel>
    </>
  );
}
