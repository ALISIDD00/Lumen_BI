import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Zap, Building2, Star, Save } from "lucide-react";

import { PageHeader, Panel } from "@/components/app/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useTheme } from "@/lib/theme";
import { updateDemoSession } from "@/lib/mock-auth";
import {
  getBillingStatus,
  upgradePlan,
  getUserPreferences,
  saveUserPreferences,
  queryKeys,
} from "@/services/analytics.service";

export const Route = createFileRoute("/_shell/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Lumen BI" },
      {
        name: "description",
        content: "Appearance, notification and forecasting preferences for your workspace.",
      },
      { property: "og:title", content: "Settings — Lumen BI" },
      { property: "og:description", content: "Control how your analytics workspace behaves." },
    ],
  }),
  component: SettingsPage,
});

const TOGGLES = [
  {
    id: "weekly",
    label: "Weekly summary email",
    hint: "A short performance recap every Monday morning.",
    on: true,
  },
  {
    id: "forecast",
    label: "Forecast ready alerts",
    hint: "Notify me when a prediction run finishes.",
    on: true,
  },
  {
    id: "quality",
    label: "Data quality warnings",
    hint: "Flag missing or invalid values found during upload.",
    on: true,
  },
  {
    id: "anomaly",
    label: "Unusual activity alerts",
    hint: "Tell me when sales fall well outside the expected range.",
    on: false,
  },
];

const PLANS = [
  {
    name: "Free",
    icon: Star,
    monthlyPrice: 0,
    annualPrice: 0,
    color: "border-border",
    badgeVariant: "secondary" as const,
    features: [
      "Max 5 dataset uploads",
      "Linear Regression only",
      "1,000 AI tokens/month",
      "Basic AI summaries",
      "Markdown export",
    ],
  },
  {
    name: "Pro",
    icon: Zap,
    monthlyPrice: 29,
    annualPrice: 290,
    color: "border-primary/60 shadow-md shadow-primary/10",
    badgeVariant: "default" as const,
    badge: "Most Popular",
    features: [
      "Unlimited dataset uploads",
      "Linear Regression + Random Forest",
      "25,000 AI tokens/month",
      "Dual Gemini + Groq AI insights",
      "Executive PDF export",
    ],
  },
  {
    name: "Enterprise",
    icon: Building2,
    monthlyPrice: 99,
    annualPrice: 990,
    color: "border-amber-500/50 shadow-md shadow-amber-500/10",
    badgeVariant: "outline" as const,
    badge: "Best Value",
    features: [
      "Everything in Pro",
      "Gradient Boosting Regressor",
      "Unlimited AI tokens",
      "Custom horizons (up to 365 days)",
      "Priority audit logs",
    ],
  },
];

interface Invoice {
  invoiceId: string;
  customer: { name: string; email: string; company: string };
  plan: string;
  billingCycle: string;
  amount: number;
  currency: string;
  date: string;
  status: string;
  nextBillingDate: string;
  description: string;
}

function SettingsPage() {
  const { theme, toggle } = useTheme();
  const queryClient = useQueryClient();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  // Preference state
  const [weeklyEmail, setWeeklyEmail] = useState(true);
  const [forecastAlerts, setForecastAlerts] = useState(true);
  const [qualityWarnings, setQualityWarnings] = useState(true);
  const [anomalyAlerts, setAnomalyAlerts] = useState(false);
  const [defaultModel, setDefaultModel] = useState("Linear Regression");
  const [defaultHorizon, setDefaultHorizon] = useState("30");
  const [currency, setCurrency] = useState("USD");

  // Fetch current subscription
  const { data: billing } = useQuery({
    queryKey: ["billing-status"],
    queryFn: getBillingStatus,
    retry: false,
  });

  const currentPlan = billing?.subscriptionPlan || "Free";

  // Fetch persisted preferences from MongoDB Atlas
  const { data: prefsData } = useQuery({
    queryKey: queryKeys.preferences,
    queryFn: getUserPreferences,
    retry: false,
  });

  useEffect(() => {
    if (prefsData?.preferences) {
      const p = prefsData.preferences;
      if (typeof p.weeklySummaryEmail === "boolean") setWeeklyEmail(p.weeklySummaryEmail);
      if (typeof p.forecastReadyAlerts === "boolean") setForecastAlerts(p.forecastReadyAlerts);
      if (typeof p.dataQualityWarnings === "boolean") setQualityWarnings(p.dataQualityWarnings);
      if (typeof p.unusualActivityAlerts === "boolean") setAnomalyAlerts(p.unusualActivityAlerts);
      if (p.defaultModel) setDefaultModel(p.defaultModel);
      if (p.defaultHorizon) setDefaultHorizon(String(p.defaultHorizon));
      if (p.currency) setCurrency(p.currency);
    }
  }, [prefsData]);

  // Save preferences mutation
  const { mutate: doSavePreferences, isPending: savingPrefs } = useMutation({
    mutationFn: (payload: any) => saveUserPreferences(payload),
    onSuccess: (res: any) => {
      toast.success("Workspace preferences saved to MongoDB Atlas!");
      queryClient.invalidateQueries({ queryKey: queryKeys.preferences });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["forecast"] });
      queryClient.invalidateQueries({ queryKey: ["billing-status"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.predictions });
      
      if (typeof window !== "undefined") {
        window.localStorage.setItem("lumen_user_preferences", JSON.stringify(res?.preferences || {}));
        const userRaw = window.localStorage.getItem("ai_bi_user");
        if (userRaw) {
          const u = JSON.parse(userRaw);
          u.preferences = { ...(u.preferences || {}), ...(res?.preferences || {}) };
          window.localStorage.setItem("ai_bi_user", JSON.stringify(u));
        }
      }
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to persist workspace preferences.");
    },
  });

  const handleSavePreferences = () => {
    let modelToSave = defaultModel;
    if (currentPlan === "Free" && defaultModel !== "Linear Regression") {
      toast.info(
        "Free plan is limited to Linear Regression. Upgrade to Pro for Random Forest, or Enterprise for Gradient Boosting."
      );
      modelToSave = "Linear Regression";
      setDefaultModel("Linear Regression");
    } else if (currentPlan === "Pro" && defaultModel.toLowerCase().includes("gradient")) {
      toast.info("Gradient Boosting Regressor requires an Enterprise plan. Selected Random Forest Regression.");
      modelToSave = "Random Forest Regression";
      setDefaultModel("Random Forest Regression");
    }

    let horizonToSave = Number(defaultHorizon);
    if ((currentPlan === "Free" || currentPlan === "Pro") && horizonToSave > 90) {
      toast.info("Horizons beyond 90 days are reserved for Enterprise. Defaulting to 90 days.");
      horizonToSave = 90;
      setDefaultHorizon("90");
    }

    doSavePreferences({
      theme,
      weeklySummaryEmail: weeklyEmail,
      forecastReadyAlerts: forecastAlerts,
      dataQualityWarnings: qualityWarnings,
      unusualActivityAlerts: anomalyAlerts,
      defaultModel: modelToSave,
      defaultHorizon: horizonToSave,
      currency,
    });
  };

  // Upgrade mutation
  const { mutate: doUpgrade, isPending: upgrading } = useMutation({
    mutationFn: ({ planName }: { planName: string }) =>
      upgradePlan(planName, billingCycle),
    onSuccess: (data: any) => {
      const newPlan = data?.user?.subscriptionPlan || data?.user?.plan || data?.invoice?.plan || "Pro";
      queryClient.invalidateQueries({ queryKey: ["billing-status"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.predictions });
      queryClient.invalidateQueries({ queryKey: queryKeys.preferences });
      updateDemoSession({ plan: newPlan });
      setInvoice(data.invoice);
      setInvoiceOpen(true);
      toast.success(`Upgraded to ${newPlan} plan!`);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Upgrade failed. Please try again.");
    },
  });

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Preferences apply to your account in this workspace."
      />

      {/* ─── Subscription & Billing ─── */}
      <Panel
        title="Subscription & Billing"
        description="Manage your Lumen BI plan. Billing is simulated — no real charges."
      >
        {/* Token Quota Progress Bar */}
        <div className="mb-6 rounded-lg border border-border/80 bg-muted/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Zap className="size-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">AI Token Quota Usage</span>
              <Badge variant="outline" className="text-[11px] font-mono">
                {currentPlan} Tier
              </Badge>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {currentPlan === "Enterprise" || billing?.isUnlimited || billing?.aiTokensLimit === -1
                ? `${(billing?.aiTokensUsed || 0).toLocaleString()} tokens used (Unlimited)`
                : `${(billing?.aiTokensUsed || 0).toLocaleString()} / ${(billing?.aiTokensLimit || 1000).toLocaleString()} tokens used`}
            </span>
          </div>
          {currentPlan !== "Enterprise" && !billing?.isUnlimited && billing?.aiTokensLimit !== -1 ? (
            <Progress
              value={Math.min(
                100,
                Math.round(((billing?.aiTokensUsed || 0) / (billing?.aiTokensLimit || 1000)) * 100)
              )}
              className="h-2"
            />
          ) : (
            <div className="h-2 w-full rounded-full bg-emerald-500/20">
              <div className="h-full w-full rounded-full bg-emerald-500" />
            </div>
          )}
          <p className="mt-2 text-[11px] text-muted-foreground">
            Quota resets monthly. AI Executive Reports deduct ~250 tokens per generation.
          </p>
        </div>

        {/* Billing cycle toggle */}
        <div className="mb-6 flex items-center gap-3">
          <span
            className={`text-sm font-medium ${billingCycle === "monthly" ? "text-foreground" : "text-muted-foreground"}`}
          >
            Monthly
          </span>
          <Switch
            checked={billingCycle === "annual"}
            onCheckedChange={(v) => setBillingCycle(v ? "annual" : "monthly")}
            aria-label="Annual billing"
          />
          <span
            className={`text-sm font-medium ${billingCycle === "annual" ? "text-foreground" : "text-muted-foreground"}`}
          >
            Annual
            <Badge variant="secondary" className="ml-1.5 text-[10px]">
              Save 20%
            </Badge>
          </span>
        </div>

        {/* Plan cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            const price = billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice;
            const isCurrent = currentPlan === plan.name;
            return (
              <div
                key={plan.name}
                className={`relative flex flex-col rounded-xl border p-5 ${plan.color} ${isCurrent ? "ring-2 ring-primary" : ""}`}
              >
                {/* Badge */}
                {plan.badge && (
                  <Badge
                    variant={plan.badgeVariant}
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px]"
                  >
                    {plan.badge}
                  </Badge>
                )}

                {/* Header */}
                <div className="mb-4 flex items-center gap-2">
                  <Icon className="size-4 text-primary" />
                  <span className="font-semibold text-foreground">{plan.name}</span>
                  {isCurrent && (
                    <Badge variant="outline" className="ml-auto text-[10px] border-success/40 text-success">
                      Current
                    </Badge>
                  )}
                </div>

                {/* Price */}
                <div className="mb-4">
                  <span className="text-3xl font-bold text-foreground">
                    ${price}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {price === 0 ? " forever" : billingCycle === "annual" ? "/year" : "/month"}
                  </span>
                </div>

                {/* Features */}
                <ul className="mb-5 flex-1 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      {f}
                    </li>
                  ))}
                </ul>

                <Button
                  variant={isCurrent ? "outline" : "default"}
                  size="sm"
                  disabled={isCurrent || upgrading}
                  onClick={() => doUpgrade({ planName: plan.name })}
                  className="w-full"
                >
                  {isCurrent ? "Current plan" : `Upgrade to ${plan.name}`}
                </Button>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* ─── Appearance ─── */}
      <Panel title="Appearance" description="Light or dark interface">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground">Dark mode</p>
            <p className="text-sm text-muted-foreground">
              Currently using the {theme === "dark" ? "dark" : "light"} theme.
            </p>
          </div>
          <Switch checked={theme === "dark"} onCheckedChange={toggle} aria-label="Toggle dark mode" />
        </div>
      </Panel>

      {/* ─── Notifications ─── */}
      <Panel title="Notifications" description="Choose what you want to hear about (email and in-app alerts)">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Weekly summary email</p>
              <p className="text-sm text-muted-foreground">A short performance recap every Monday morning.</p>
            </div>
            <Switch checked={weeklyEmail} onCheckedChange={setWeeklyEmail} aria-label="Weekly summary email" />
          </div>

          <Separator className="my-2" />

          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Forecast ready alerts</p>
              <p className="text-sm text-muted-foreground">Notify me via email and in-app bell when a predictive run finishes.</p>
            </div>
            <Switch checked={forecastAlerts} onCheckedChange={setForecastAlerts} aria-label="Forecast ready alerts" />
          </div>

          <Separator className="my-2" />

          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Data quality warnings</p>
              <p className="text-sm text-muted-foreground">Flag missing or sparse values detected during dataset ingestion (&lt; 75%).</p>
            </div>
            <Switch checked={qualityWarnings} onCheckedChange={setQualityWarnings} aria-label="Data quality warnings" />
          </div>

          <Separator className="my-2" />

          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Unusual activity alerts</p>
              <p className="text-sm text-muted-foreground">Groq AI anomaly detection when actuals fluctuate outside baseline confidence bands.</p>
            </div>
            <Switch checked={anomalyAlerts} onCheckedChange={setAnomalyAlerts} aria-label="Unusual activity alerts" />
          </div>
        </div>
      </Panel>

      {/* ─── Forecasting defaults ─── */}
      <Panel
        title="Forecasting & Currency Defaults"
        description="Synchronized across Dashboard, Analytics, and Predictions"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Default model</Label>
              {currentPlan === "Free" ? (
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  Free: Linear only
                </Badge>
              ) : currentPlan === "Pro" ? (
                <Badge variant="outline" className="text-[10px] text-primary">
                  Pro: Linear + RF
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] text-amber-500">
                  Enterprise: All 3
                </Badge>
              )}
            </div>
            <Select value={defaultModel} onValueChange={setDefaultModel}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Linear Regression">
                  Linear Regression {currentPlan === "Free" ? "✓" : ""}
                </SelectItem>
                <SelectItem value="Random Forest Regression">
                  Random Forest Regression {currentPlan === "Free" ? "🔒 (Pro)" : ""}
                </SelectItem>
                <SelectItem value="Gradient Boosting Regressor">
                  Gradient Boosting Regressor {currentPlan !== "Enterprise" ? "🔒 (Enterprise)" : ""}
                </SelectItem>
              </SelectContent>
            </Select>
            {currentPlan === "Free" && defaultModel !== "Linear Regression" && (
              <p className="text-[11px] text-amber-500 font-medium">
                {defaultModel} requires a plan upgrade. Linear Regression will be used on Free.
              </p>
            )}
            {currentPlan === "Pro" && defaultModel.toLowerCase().includes("gradient") && (
              <p className="text-[11px] text-amber-500 font-medium">
                Gradient Boosting Regressor requires an Enterprise plan.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Default horizon</Label>
            <Select value={defaultHorizon} onValueChange={setDefaultHorizon}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="90">90 days</SelectItem>
                <SelectItem value="180">
                  180 days {currentPlan !== "Enterprise" ? "🔒 (Enterprise)" : ""}
                </SelectItem>
                <SelectItem value="365">
                  365 days {currentPlan !== "Enterprise" ? "🔒 (Enterprise)" : ""}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Workspace Currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD ($ - US Dollar)</SelectItem>
                <SelectItem value="GBP">GBP (£ - British Pound)</SelectItem>
                <SelectItem value="EUR">EUR (€ - Euro)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <Button onClick={handleSavePreferences} disabled={savingPrefs}>
            <Save className="mr-1.5 size-4" />
            {savingPrefs ? "Saving to Database..." : "Save preferences"}
          </Button>
          <span className="text-xs text-muted-foreground">
            Saved preferences are permanently stored in MongoDB Atlas and take effect immediately.
          </span>
        </div>
      </Panel>

      {/* ─── Invoice Modal ─── */}
      <Dialog open={invoiceOpen} onOpenChange={setInvoiceOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-success" />
              Upgrade Successful
            </DialogTitle>
            <DialogDescription>
              Your subscription has been updated. Here is your invoice summary.
            </DialogDescription>
          </DialogHeader>

          {invoice && (
            <div className="space-y-3 rounded-xl border border-border bg-elevated/50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Invoice ID</span>
                <span className="font-mono font-semibold text-foreground">{invoice.invoiceId}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-medium text-foreground">
                  {invoice.plan} ({invoice.billingCycle})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-semibold text-foreground">
                  {invoice.amount === 0 ? "Free" : `$${invoice.amount} ${invoice.currency}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="outline" className="border-success/40 text-success text-[11px]">
                  {invoice.status}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span className="text-foreground">
                  {new Date(invoice.date).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Next billing</span>
                <span className="text-foreground">
                  {new Date(invoice.nextBillingDate).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <Separator />
              <p className="text-center text-xs text-muted-foreground">{invoice.description}</p>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setInvoiceOpen(false)} className="w-full">
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
