import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Database, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getDatasets, queryKeys } from "@/services/analytics.service";
import type { Dataset } from "@/types";

export const LUMEN_ACTIVE_DATASET_STORAGE_KEY = "lumen_active_dataset_id";

export function useActiveDataset() {
  const queryClient = useQueryClient();
  const datasetsQuery = useQuery({
    queryKey: queryKeys.datasets,
    queryFn: getDatasets,
  });
  const datasets: Dataset[] = datasetsQuery.data ?? [];

  const [activeDatasetId, setActiveDatasetIdState] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(LUMEN_ACTIVE_DATASET_STORAGE_KEY) || "";
    }
    return "";
  });

  // Keep state synchronized with datasets
  useEffect(() => {
    if (datasets.length > 0) {
      const match = datasets.find((d) => d.id === activeDatasetId);
      if (!match) {
        const defaultId = datasets[0]?.id || "";
        setActiveDatasetIdState(defaultId);
        if (typeof window !== "undefined" && defaultId) {
          window.localStorage.setItem(LUMEN_ACTIVE_DATASET_STORAGE_KEY, defaultId);
        }
      }
    } else if (!datasetsQuery.isLoading && datasets.length === 0) {
      if (activeDatasetId) {
        setActiveDatasetIdState("");
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(LUMEN_ACTIVE_DATASET_STORAGE_KEY);
        }
      }
    }
  }, [datasets, activeDatasetId, datasetsQuery.isLoading]);

  const setActiveDatasetId = (id: string) => {
    setActiveDatasetIdState(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LUMEN_ACTIVE_DATASET_STORAGE_KEY, id);
    }
    // Invalidate queries so all charts and metrics immediately refetch for this dataset
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
    queryClient.invalidateQueries({ queryKey: ["forecast"] });
    queryClient.invalidateQueries({ queryKey: ["predictions"] });
    queryClient.invalidateQueries({ queryKey: ["reports"] });
    queryClient.invalidateQueries({ queryKey: ["insights"] });
  };

  const activeDataset = datasets.find((d) => d.id === activeDatasetId) || datasets[0] || null;

  return {
    datasets,
    isLoading: datasetsQuery.isLoading,
    activeDatasetId,
    activeDataset,
    setActiveDatasetId,
    refetchDatasets: datasetsQuery.refetch,
  };
}

export function DatasetSelector({
  activeId,
  onSelect,
  className,
}: {
  activeId?: string;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const { datasets, activeDatasetId, setActiveDatasetId, isLoading } = useActiveDataset();
  const currentId = activeId ?? activeDatasetId;

  if (isLoading) {
    return (
      <div className="flex h-9 items-center gap-2 rounded-lg border border-border bg-elevated/40 px-3 text-xs text-muted-foreground animate-pulse">
        <Database className="size-3.5 text-primary" />
        <span>Loading datasets…</span>
      </div>
    );
  }

  if (datasets.length === 0) {
    return (
      <Link
        to="/data"
        className="flex h-9 items-center gap-2 rounded-lg border border-dashed border-primary/40 bg-primary/5 px-3 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
      >
        <UploadCloud className="size-3.5" />
        <span>Upload Dataset</span>
      </Link>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className || ""}`}>
      <span className="hidden text-xs font-medium text-muted-foreground sm:inline-flex items-center gap-1.5">
        <Database className="size-3.5 text-primary" /> Active Dataset:
      </span>
      <Select
        value={currentId || datasets[0]?.id || ""}
        onValueChange={(val) => {
          setActiveDatasetId(val);
          if (onSelect) onSelect(val);
        }}
      >
        <SelectTrigger className="h-9 w-[220px] max-w-full text-xs font-medium">
          <SelectValue placeholder="Select Dataset" />
        </SelectTrigger>
        <SelectContent align="end" className="w-[260px]">
          {datasets.map((d) => (
            <SelectItem key={d.id} value={d.id} className="text-xs">
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="truncate max-w-[150px] font-medium">{d.name}</span>
                <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                  {d.records} rows
                </Badge>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
