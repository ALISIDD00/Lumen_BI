import { Link, useRouter } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Database,
  Eye,
  FileText,
  LayoutDashboard,
  Lightbulb,
  LineChart,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  User as UserIcon,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useState, useEffect, type ReactNode } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/lib/theme";
import { readDemoSession, signOutDemo } from "@/lib/mock-auth";
import { DemoPreviewModal } from "@/components/app/demo-preview-modal";
import { cn } from "@/lib/utils";
import {
  getNotifications,
  getBillingStatus,
  markNotificationRead,
  markAllNotificationsRead,
  queryKeys,
  fmt,
} from "@/services/analytics.service";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const MAIN_NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/data", label: "Data", icon: Database },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/predictions", label: "Predictions", icon: LineChart },
  { to: "/insights", label: "Insights", icon: Lightbulb },
  { to: "/reports", label: "Reports", icon: FileText },
];

const ACCOUNT_NAV: NavItem[] = [
  { to: "/profile", label: "Profile", icon: UserIcon },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/admin", label: "Admin panel", icon: Shield },
];

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
        <LineChart className="size-4.5" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-sm font-semibold tracking-tight text-foreground">
          Lumen BI
        </span>
        <span className="block text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Predictive analytics
        </span>
      </span>
    </span>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const session = mounted ? readDemoSession() : { role: "User" };
  const isAdmin = session.role === "Admin" || session.role === "admin";

  const visibleAccountNav = ACCOUNT_NAV.filter((item) => {
    if (item.to === "/admin") return isAdmin;
    return true;
  });

  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      <div>
        <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Workspace
        </p>
        <ul className="space-y-1">
          {MAIN_NAV.map((item) => (
            <li key={item.to}>
              <SideLink item={item} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <div className="flex items-center justify-between px-2 pb-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Account
          </p>
          {isAdmin && (
            <Badge variant="outline" className="border-primary/40 text-[9px] text-primary">
              Admin
            </Badge>
          )}
        </div>
        <ul className="space-y-1">
          {visibleAccountNav.map((item) => (
            <li key={item.to}>
              <SideLink item={item} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

function SideLink({ item, onNavigate }: { item: NavItem; onNavigate?: (() => void) | undefined }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className="group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
      activeProps={{
        className:
          "bg-primary/12 text-foreground ring-1 ring-primary/25 hover:bg-primary/12 hover:text-foreground",
      }}
      activeOptions={{ exact: false }}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function UserMenu({ onOpenDemo }: { onOpenDemo?: () => void }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const session = mounted ? readDemoSession() : { fullName: "User", email: "", role: "User", businessName: "" };
  const initials = session.fullName
    ? session.fullName.split(" ").map((p) => p[0]).slice(0, 2).join("")
    : "U";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-full border border-border bg-elevated py-1 pl-1 pr-3 text-left transition-colors hover:border-primary/40">
          <Avatar className="size-7">
            <AvatarFallback className="bg-primary/15 text-[11px] font-semibold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden min-w-0 sm:block">
            <span className="block max-w-[9rem] truncate text-xs font-semibold text-foreground">
              {session.fullName}
            </span>
            <span className="block max-w-[9rem] truncate text-[10px] text-muted-foreground">
              {session.role === "Admin" || session.role === "admin" ? "Admin" : session.businessName || "SME User"}
            </span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {session.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserIcon className="size-4" aria-hidden /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <Settings className="size-4" aria-hidden /> Settings
          </Link>
        </DropdownMenuItem>
        {onOpenDemo && (
          <DropdownMenuItem onClick={onOpenDemo}>
            <Eye className="size-4" aria-hidden /> View Demo Preview
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            signOutDemo();
            void router.navigate({ to: "/login" });
          }}
        >
          <LogOut className="size-4" aria-hidden /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function formatRelativeTime(dateString: string | Date | undefined): string {
  if (!dateString) return "";
  const d = new Date(dateString);
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return fmt.date(typeof dateString === "string" ? dateString : dateString.toISOString());
}

function NotificationMenu() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: getNotifications,
    refetchInterval: 8000,
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount ?? 0;

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });

  const markSingleMutation = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });

  const handleNotificationClick = (n: any) => {
    if (!n.read) {
      markSingleMutation.mutate(n.id);
    }
    if (n.link) {
      void router.navigate({ to: n.link });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative"
          aria-label="Open notifications menu"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-background animate-in zoom-in-50">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0 sm:w-96 shadow-lg">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-sm text-foreground">Notifications</h3>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="text-[10px]">
                {unreadCount} unread
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-primary hover:text-primary"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
            >
              <CheckCheck className="mr-1 size-3.5" /> Mark all read
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              <Bell className="mx-auto mb-2 size-6 text-muted-foreground/40" />
              <p className="font-medium text-foreground">All caught up!</p>
              <p className="mt-0.5">No alerts or warnings at this time.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleNotificationClick(n)}
                className={`group flex items-start gap-3 p-3.5 text-left transition-colors cursor-pointer hover:bg-elevated/70 ${
                  !n.read ? "bg-primary/[0.04]" : ""
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {n.type === "quality_warning" ? (
                    <div className="grid size-7 place-items-center rounded-lg bg-amber-500/15 text-amber-500">
                      <AlertTriangle className="size-3.5" />
                    </div>
                  ) : n.type === "anomaly_detected" ? (
                    <div className="grid size-7 place-items-center rounded-lg bg-rose-500/15 text-rose-500">
                      <AlertCircle className="size-3.5" />
                    </div>
                  ) : n.type === "forecast_ready" ? (
                    <div className="grid size-7 place-items-center rounded-lg bg-emerald-500/15 text-emerald-500">
                      <LineChart className="size-3.5" />
                    </div>
                  ) : n.type === "plan_alert" ? (
                    <div className="grid size-7 place-items-center rounded-lg bg-amber-500/15 text-amber-500">
                      <Zap className="size-3.5" />
                    </div>
                  ) : (
                    <div className="grid size-7 place-items-center rounded-lg bg-primary/15 text-primary">
                      <Bell className="size-3.5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className={`text-xs font-semibold truncate ${!n.read ? "text-foreground" : "text-muted-foreground"}`}>
                      {n.title}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!n.read && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-5 rounded text-muted-foreground opacity-60 hover:opacity-100 hover:text-foreground"
                          title="Mark as read"
                          onClick={(e) => {
                            e.stopPropagation();
                            markSingleMutation.mutate(n.id);
                          }}
                        >
                          <Check className="size-3" />
                        </Button>
                      )}
                      {!n.read && (
                        <span className="size-1.5 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {n.message}
                  </p>
                  <span className="mt-1 block text-[10px] text-muted-foreground/70">
                    {formatRelativeTime(n.createdAt)} · {fmt.dateTime(n.createdAt)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TokenUsagePill() {
  const { data: billing } = useQuery({
    queryKey: ["billing-status"],
    queryFn: getBillingStatus,
    refetchInterval: 15000,
  });

  const plan = billing?.subscriptionPlan || billing?.plan || "Free";
  const isUnlimited = plan === "Enterprise" || billing?.isUnlimited || billing?.aiTokensLimit === -1;
  const used = billing?.aiTokensUsed ?? 0;
  const limit = billing?.aiTokensLimit ?? (plan === "Pro" ? 25000 : 1000);

  if (isUnlimited) {
    return (
      <Link
        to="/settings"
        title="Enterprise Plan: Unlimited AI Tokens"
        className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 sm:inline-flex transition-colors hover:bg-emerald-500/20"
      >
        <Zap className="size-3.5 fill-current" />
        <span>Unlimited AI</span>
      </Link>
    );
  }

  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const isHigh = percent >= 80;

  return (
    <Link
      to="/settings"
      title={`AI Token Quota: ${used.toLocaleString()} / ${limit.toLocaleString()} tokens used (${percent}%)`}
      className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex transition-colors ${
        isHigh
          ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
          : "border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
      }`}
    >
      <Zap className="size-3.5 fill-current" />
      <span>
        ⚡ {used.toLocaleString()} / {limit.toLocaleString()}
      </span>
    </Link>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}

/** Authenticated application shell: fixed sidebar + sticky top bar. */
export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const session = mounted ? readDemoSession() : { role: "User" };
  const isAdmin = session.role === "Admin" || session.role === "admin";

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-4">
          <Link to="/">
            <BrandMark />
          </Link>
        </div>
        <NavLinks />
        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-xl border border-primary/30 bg-primary/[0.08] p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
              <span className="inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
              AI Services Live
            </p>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
              MongoDB Atlas, Python ML (8000), Gemini & Groq APIs active.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex h-full w-72 max-w-[85%] flex-col border-r border-sidebar-border bg-sidebar">
            <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
              <BrandMark />
              <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)}>
                <X className="size-4" />
              </Button>
            </div>
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur md:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </Button>
          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              placeholder="Search datasets, reports, predictions…"
              className="h-9 bg-elevated pl-9"
              aria-label="Search workspace"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="hidden sm:inline-flex cursor-pointer"
              title="Click to view visual demo preview"
            >
              <Badge variant="outline" className="gap-1.5 border-success/30 bg-success/10 text-success transition-all hover:bg-success/20 hover:border-success/50">
                <span className="size-1.5 rounded-full bg-current animate-pulse" aria-hidden />
                Demo preview
              </Badge>
            </button>
            <TokenUsagePill />
            <NotificationMenu />
            <ThemeToggle />
            <UserMenu onOpenDemo={() => setDemoModalOpen(true)} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 md:px-6 md:py-8">
          {children}
        </main>
      </div>

      <DemoPreviewModal
        open={demoModalOpen}
        onOpenChange={setDemoModalOpen}
        initialMode={isAdmin ? "admin" : "user"}
        durationSeconds={12}
      />
    </div>
  );
}

/** Centered card layout used by every authentication screen. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div className="hero-mesh pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link to="/">
            <BrandMark />
          </Link>
        </div>
        <div className="surface p-6 md:p-8">
          <h1 className="font-display text-xl font-semibold text-foreground">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer ? (
          <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}