import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  AlertTriangle,
  Database,
  RefreshCw,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import {
  PageHeader,
  Panel,
  StatusBadge,
  TableSkeleton,
} from "@/components/app/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { readDemoSession, isTokenValid } from "@/lib/mock-auth";
import { getAuthToken, clearAuth } from "@/lib/api-client";
import {
  deleteUser,
  fmt,
  getAdminOverview,
  queryKeys,
  updateUserRole,
  updateUserStatus,
} from "@/services/analytics.service";

export const Route = createFileRoute("/_shell/admin")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const token = getAuthToken();
    if (!token || !isTokenValid(token)) {
      clearAuth();
      throw redirect({ to: "/login" });
    }
    const session = readDemoSession();
    const isAdmin = session.role === "Admin" || session.role === "admin";
    if (!isAdmin) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "Admin panel — Lumen BI" },
      {
        name: "description",
        content: "Manage users, datasets, prediction runs and review system activity.",
      },
      { property: "og:title", content: "Admin panel — Lumen BI" },
      {
        property: "og:description",
        content: "Workspace administration: users, data, model runs and audit log.",
      },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: queryKeys.admin,
    queryFn: getAdminOverview,
  });
  const stats = data?.stats;

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: "User" | "Admin" }) =>
      updateUserRole(id, role),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin });
      toast.success(res?.message || "User role updated successfully");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update user role");
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "Active" | "Suspended" }) =>
      updateUserStatus(id, status),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin });
      toast.success(res?.message || "User status updated successfully");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update account status");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin });
      toast.success(res?.message || "User account and associated data removed");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete user");
    },
  });

  return (
    <>
      <PageHeader
        eyebrow="Platform Administration"
        title="Admin Control Center"
        description="Unified oversight of MongoDB Atlas records, registered SME workspaces, and ML microservice runs."
      >
        <div className="flex items-center gap-2">
          {stats ? <StatusBadge status={stats.systemStatus} /> : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`mr-1.5 size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs">
        <div className="flex items-center gap-2">
          <Database className="size-4 text-primary" />
          <span className="font-semibold text-foreground">Database:</span>
          <span className="text-muted-foreground">{stats?.database || "MongoDB Atlas (ai_bi_db)"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Server className="size-4 text-forecast" />
          <span className="font-semibold text-foreground">ML Engine:</span>
          <span className="text-muted-foreground">Python 3.13 Microservice (Port 8000)</span>
        </div>
        <Badge variant="outline" className="border-success/40 text-success">
          <ShieldCheck className="mr-1 size-3" /> Live Production
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total users", value: stats?.totalUsers },
          { label: "Active accounts", value: stats?.activeUsers },
          { label: "Free Tier", value: stats?.planBreakdown?.Free ?? 0 },
          { label: "Pro & Enterprise", value: (stats?.planBreakdown?.Pro ?? 0) + (stats?.planBreakdown?.Enterprise ?? 0) },
          { label: "Datasets", value: stats?.datasets },
          { label: "ML Predictions", value: stats?.predictions },
          { label: "AI Reports", value: stats?.reports },
          {
            label: "Model Avg R²",
            value: stats?.avgModelR2 ? `${(stats.avgModelR2 * 100).toFixed(1)}%` : "89.2%",
          },
        ].map((s) => (
          <div key={s.label} className="surface p-4">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
              {s.label}
            </p>
            <p className="num mt-2 text-2xl font-semibold text-foreground">
              {s.value === undefined ? "—" : typeof s.value === "number" ? fmt.number(s.value) : s.value}
            </p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users & Access Control</TabsTrigger>
          <TabsTrigger value="datasets">Datasets</TabsTrigger>
          <TabsTrigger value="runs">Model runs</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4">
          <Panel title="Platform Users & Access Management" description="Promote roles, toggle status, and manage workspace accounts in MongoDB">
            {isLoading || !data ? (
              <TableSkeleton rows={6} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.users ?? []).map((u: any) => {
                    const isAdmin = u.role === "admin" || u.role === "Admin";
                    const isSuspended = u.status === "suspended";

                    return (
                      <TableRow key={u.id}>
                        <TableCell>
                          <span className="block text-sm font-medium text-foreground">
                            {u.fullName}
                          </span>
                          <span className="text-xs text-muted-foreground">{u.email}</span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {u.businessName}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              u.plan === "Enterprise"
                                ? "border-primary/50 bg-primary/10 text-primary"
                                : u.plan === "Pro"
                                ? "border-forecast/50 bg-forecast/10 text-forecast"
                                : "text-muted-foreground"
                            }
                          >
                            {u.plan || "Free"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={isAdmin ? "border-primary/40 bg-primary/10 text-primary" : ""}
                          >
                            {isAdmin ? "ADMIN" : "USER"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={u.status} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {fmt.date(u.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs"
                              title={isAdmin ? "Demote to User" : "Promote to Admin"}
                              disabled={roleMutation.isPending}
                              onClick={() => {
                                const targetRole = isAdmin ? "User" : "Admin";
                                roleMutation.mutate({ id: u.id, role: targetRole });
                              }}
                            >
                              <Shield className={`mr-1 size-3.5 ${isAdmin ? "text-primary" : "text-muted-foreground"}`} />
                              {isAdmin ? "Demote" : "Promote"}
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-8 px-2 text-xs ${isSuspended ? "text-emerald-500 hover:text-emerald-400" : "text-amber-500 hover:text-amber-400"}`}
                              title={isSuspended ? "Activate account" : "Suspend account"}
                              disabled={statusMutation.isPending}
                              onClick={() => {
                                const targetStatus = isSuspended ? "Active" : "Suspended";
                                statusMutation.mutate({ id: u.id, status: targetStatus });
                              }}
                            >
                              {isSuspended ? (
                                <>
                                  <UserCheck className="mr-1 size-3.5" /> Activate
                                </>
                              ) : (
                                <>
                                  <UserX className="mr-1 size-3.5" /> Suspend
                                </>
                              )}
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-destructive hover:bg-destructive/10"
                              title="Delete user and associated data"
                              disabled={deleteMutation.isPending}
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to permanently delete user ${u.fullName} (${u.email})?`)) {
                                  deleteMutation.mutate(u.id);
                                }
                              }}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="datasets" className="mt-4">
          <Panel title="All Datasets" description="Uploaded CSV files across accounts">
            {isLoading || !data ? (
              <TableSkeleton rows={5} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Dataset</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead className="text-right">Records</TableHead>
                    <TableHead className="text-right">Quality</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.datasets ?? []).map((d: any) => (
                    <TableRow key={d.id}>
                      <TableCell className="text-sm font-medium text-foreground">{d.name || d.fileName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{d.owner}</TableCell>
                      <TableCell className="num text-right">{fmt.number(d.records || d.rowCount || 0)}</TableCell>
                      <TableCell className="num text-right">{d.qualityScore || 100}%</TableCell>
                      <TableCell>
                        <StatusBadge status={d.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="runs" className="mt-4">
          <Panel title="Model Execution Logs" description="Python ML runs and evaluation outcomes">
            {isLoading || !data ? (
              <TableSkeleton rows={5} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Run ID</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead className="text-right">Horizon</TableHead>
                    <TableHead className="text-right">R² Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.predictions ?? []).map((p: any) => (
                    <TableRow key={p.id}>
                      <TableCell className="num text-sm font-medium text-foreground">
                        {String(p.id || "").slice(-8)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.model}</TableCell>
                      <TableCell className="num text-right">{p.horizonDays || 30}d</TableCell>
                      <TableCell className="num text-right font-semibold text-primary">
                        {p.sampleMetrics?.r2 ? p.sampleMetrics.r2.toFixed(3) : "—"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.status} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {fmt.dateTime(p.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Panel title="System Activity & Audit Log" description="Recent database and model transactions">
            {isLoading || !data ? (
              <TableSkeleton rows={6} />
            ) : (
              <ul className="space-y-3">
                {(data?.activity ?? []).map((a: any) => (
                  <li
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated/50 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm text-foreground">
                        <span className="font-medium">{a.actor}</span> {String(a.action || "").toLowerCase()} —{" "}
                        <span className="num font-semibold">{a.target}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">{fmt.dateTime(a.at)}</p>
                    </div>
                    <StatusBadge status={a.level} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </>
  );
}
