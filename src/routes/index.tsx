import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BarChart3,
  Brain,
  CheckCircle2,
  Database,
  FileText,
  LineChart,
  Lightbulb,
  Moon,
  Play,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  Zap,
} from "lucide-react";

import { BrandMark } from "@/components/app/shell";
import { ForecastChart, SharePieChart } from "@/components/app/charts";
import { DemoNotice } from "@/components/app/primitives";
import { DemoPreviewModal, type DemoMode } from "@/components/app/demo-preview-modal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useTheme } from "@/lib/theme";
import { isAuthenticated, signInDemo } from "@/lib/mock-auth";
import { CATEGORIES, buildForecastSeries } from "@/mock/business";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lumen BI — Predictive analytics for growing businesses" },
      {
        name: "description",
        content:
          "Upload your sales data, understand what happened, and forecast what happens next. Dashboards, predictions and plain-language insights for SMEs.",
      },
      { property: "og:title", content: "Lumen BI — Predictive analytics for growing businesses" },
      {
        property: "og:description",
        content:
          "Dashboards, machine-learning forecasts and plain-language insights built for small and medium enterprises.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Upload,
    title: "Simple data upload",
    body: "Drop in a CSV or Excel export. Columns are detected, validated and scored for quality before anything is analysed.",
  },
  {
    icon: BarChart3,
    title: "Interactive dashboards",
    body: "Revenue, orders, profit and growth in one view, with filters for date range, product category and region.",
  },
  {
    icon: LineChart,
    title: "Sales forecasting",
    body: "Regression models project the next 7, 30 or 90 days with a confidence band so you can see the range, not just a line.",
  },
  {
    icon: Lightbulb,
    title: "Plain-language insights",
    body: "Automatically written observations — what grew, what slipped, and which products need attention this week.",
  },
  {
    icon: FileText,
    title: "Exportable reports",
    body: "Turn any period into a shareable performance summary, sales analysis or forecast report.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based access",
    body: "Owners, managers and analysts each get the right level of access, with an admin view over the whole workspace.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Upload your sales history",
    body: "Export from your POS, accounting tool or spreadsheet. Lumen BI validates dates, amounts and categories on the way in.",
  },
  {
    step: "02",
    title: "Explore what happened",
    body: "Dashboards break down revenue by product, category, region and customer segment across any date range.",
  },
  {
    step: "03",
    title: "Predict what happens next",
    body: "Choose a horizon and a model, then review the projected trend together with its evaluation metrics.",
  },
  {
    step: "04",
    title: "Act on the recommendations",
    body: "Prioritised suggestions tell you where to reorder, where margins slipped and which segment to push.",
  },
];

const MODELS = [
  {
    name: "Linear Regression",
    tag: "Free Tier",
    body: "Fast, explainable parametric regression. Ideal for identifying core seasonal demand curves and establishing reliable trend baselines.",
    points: ["Trend & calendar decomposition", "Interpretable coefficients", "Instant training without overhead"],
  },
  {
    name: "Random Forest Regression",
    tag: "Pro Tier",
    body: "Ensemble bagging decision trees that capture non-linear demand interactions across categories, regions, and promo intervals.",
    points: ["Handles multi-category volatility", "Feature importance evaluation", "Resilient to transaction outliers"],
  },
  {
    name: "Gradient Boosting Regressor",
    tag: "Enterprise Tier",
    body: "Sequential residual boosting for intricate sales patterns. Iteratively minimizes variance to deliver our highest forecasting accuracy.",
    points: ["Sequential residual optimization", "Superior accuracy on non-linear trends", "Fine-tuned hyperparameter tuning"],
  },
];

const PLANS = [
  {
    name: "Free",
    price: "$0",
    note: "Free forever · No card required",
    features: [
      "Max 5 dataset uploads",
      "Linear Regression model",
      "1,000 monthly AI tokens",
      "Interactive sales dashboards",
      "Markdown report exports",
    ],
  },
  {
    name: "Pro",
    price: "$29",
    note: "per month · Save 20% on annual billing",
    features: [
      "Unlimited dataset uploads",
      "Linear + Random Forest models",
      "25,000 monthly AI tokens",
      "Dual Gemini & Groq AI insights",
      "Executive branded PDF exports",
    ],
    highlight: true,
  },
  {
    name: "Enterprise",
    price: "$99",
    note: "per month · Dedicated performance tier",
    features: [
      "Everything in Pro tier",
      "Gradient Boosting Regressor",
      "Unlimited AI tokens (no caps)",
      "Extended horizons (up to 365 days)",
      "Priority audit logs & role security",
    ],
  },
];

const FAQS = [
  {
    q: "What data format does Lumen BI accept?",
    a: "Standard CSV files exported from your POS, accounting software, or spreadsheets. Our ingestion engine automatically checks column schemas, dates, currency symbols, and generates a data quality health score.",
  },
  {
    q: "How accurate are the machine learning forecasts?",
    a: "Every forecast run outputs empirical evaluation metrics: R², Root Mean Squared Error (RMSE), and Mean Absolute Error (MAE). This transparent approach ensures you evaluate model confidence against real historical trends before making inventory decisions.",
  },
  {
    q: "How does the predictive analytics engine work?",
    a: "Lumen BI combines a dedicated Python scikit-learn microservice with dual LLM analysis: Gemini generates strategic executive summaries, while Groq scans for demand anomalies. If the Python worker is processing large batches, a native Node.js statistical regression engine ensures zero downtime.",
  },
  {
    q: "Can my team collaborate in one workspace?",
    a: "Yes. Workspaces support Owner, Manager, and Analyst roles with an administrative console covering team access, datasets, model executions, and audit records.",
  },
];

function TopBar({ onOpenDemo }: { onOpenDemo?: (mode: DemoMode) => void }) {
  const { theme, toggle } = useTheme();
  const [authed, setAuthed] = useState(() => (typeof window !== "undefined" ? isAuthenticated() : false));

  useEffect(() => {
    setAuthed(isAuthenticated());
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 md:px-6">
        <Link to="/">
          <BrandMark />
        </Link>
        <nav className="ml-auto hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="#features" className="transition-colors hover:text-foreground">
            Features
          </a>
          <a href="#how" className="transition-colors hover:text-foreground">
            How it works
          </a>
          <a href="#models" className="transition-colors hover:text-foreground">
            Models
          </a>
          <a href="#pricing" className="transition-colors hover:text-foreground">
            Pricing
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Button variant="outline" size="icon" onClick={toggle} aria-label="Toggle colour theme">
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          {onOpenDemo && !authed && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenDemo("user")}
              className="hidden sm:inline-flex text-xs"
            >
              <Play className="mr-1.5 size-3 text-primary" /> Watch Demo
            </Button>
          )}
          {authed ? (
            <Button asChild>
              <Link to="/dashboard">Open Workspace</Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden sm:inline-flex">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Landing() {
  const router = useRouter();
  const forecast = buildForecastSeries(30);
  const [authed, setAuthed] = useState(() => (typeof window !== "undefined" ? isAuthenticated() : false));
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoModalMode, setDemoModalMode] = useState<DemoMode>("user");

  useEffect(() => {
    setAuthed(isAuthenticated());
  }, []);

  const openDemoPreview = (mode: DemoMode = "user") => {
    setDemoModalMode(mode);
    setDemoModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <TopBar onOpenDemo={openDemoPreview} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="hero-mesh pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[1.05fr_1fr] lg:items-center">
          <div>
            <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/10 text-primary">
              <Sparkles className="size-3.5" aria-hidden />
              Predictive Business Intelligence for Growing SMEs
            </Badge>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-foreground md:text-5xl lg:text-[3.4rem]">
              Clear answers from your sales data.
              <span className="block text-primary">Reliable forecasts for what comes next.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Lumen BI turns everyday POS, invoice, and ecommerce exports into interactive dashboards,
              scikit-learn predictive forecasts, and plain-language executive summaries your whole team can act on.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {authed ? (
                <Button size="lg" asChild>
                  <Link to="/dashboard">Open Workspace</Link>
                </Button>
              ) : (
                <>
                  <Button size="lg" asChild>
                    <Link to="/register">Create free account</Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => openDemoPreview("user")}
                  >
                    <Play className="mr-2 size-4 text-primary" /> Watch Demo Preview
                  </Button>
                  <Button
                    size="lg"
                    variant="ghost"
                    onClick={() => openDemoPreview("admin")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Shield className="mr-1.5 size-4 text-forecast" /> Admin Preview
                  </Button>
                </>
              )}
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
              {[
                { k: "48k+", v: "Rows analysed per upload" },
                { k: "90 days", v: "Maximum forecast horizon" },
                { k: "3 models", v: "Linear, Forest & Gradient Boost" },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="num text-xl font-semibold text-foreground">{s.k}</dt>
                  <dd className="mt-1 text-xs leading-snug text-muted-foreground">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <Card className="gap-0 overflow-hidden py-0 shadow-[var(--shadow-lift)]">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <p className="text-sm font-semibold text-foreground">30-day sales forecast</p>
                <p className="text-xs text-muted-foreground">Random Forest Regression · demo data</p>
              </div>
              <Badge variant="outline" className="border-forecast/30 bg-forecast/10 text-forecast">
                Predicted
              </Badge>
            </div>
            <div className="px-3 py-4">
              <ForecastChart data={forecast} height={280} />
            </div>
            <div className="border-t border-border bg-elevated/60 px-5 py-3">
              <DemoNotice className="border-0 bg-transparent px-0 py-0">
                Sample figures shown while the prediction service is connected.
              </DemoNotice>
            </div>
          </Card>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Platform
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              Everything from raw export to confident decision
            </h2>
            <p className="mt-3 text-muted-foreground">
              Six connected modules cover the full analytics workflow, so nothing lives in a
              spreadsheet on someone&apos;s laptop.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card
                key={f.title}
                className="gap-0 py-0 shadow-[var(--shadow-card)] transition-colors hover:border-primary/40"
              >
                <div className="p-5">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/25">
                    <f.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-b border-border bg-elevated/40">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              How it works
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              Four steps, no data team required
            </h2>
            <ol className="mt-8 space-y-6">
              {STEPS.map((s) => (
                <li key={s.step} className="flex gap-4">
                  <span className="num grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-card text-sm font-semibold text-primary">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <Card className="gap-0 overflow-hidden py-0 shadow-[var(--shadow-card)]">
            <div className="border-b border-border px-5 py-3.5">
              <p className="text-sm font-semibold text-foreground">Revenue by category</p>
              <p className="text-xs text-muted-foreground">Last 30 days · demo workspace</p>
            </div>
            <div className="px-3 py-4">
              <SharePieChart data={CATEGORIES} height={300} />
            </div>
          </Card>
        </div>
      </section>

      {/* Models */}
      <section id="models" className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Prediction engine
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              Three scikit-learn models, transparently evaluated
            </h2>
            <p className="mt-3 text-muted-foreground">
              Every prediction run outputs empirical validation metrics (R², Root Mean Squared Error, and Mean Absolute Error),
              so your forecasts are grounded in real statistical confidence.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {MODELS.map((m) => (
              <Card key={m.name} className="gap-0 py-0 shadow-[var(--shadow-card)]">
                <div className="p-6 flex flex-col h-full">
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-forecast/12 text-forecast ring-1 ring-forecast/25">
                      <Brain className="size-5" aria-hidden />
                    </span>
                    <Badge variant="outline">{m.tag}</Badge>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">{m.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground flex-1">{m.body}</p>
                  <ul className="mt-4 space-y-2 border-t border-border/60 pt-4">
                    {m.points.map((p) => (
                      <li key={p} className="flex items-start gap-2 text-xs text-foreground/85">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-b border-border bg-elevated/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Transparent Pricing</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              Predictable tiers tailored for growing businesses
            </h2>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {PLANS.map((p) => (
              <Card
                key={p.name}
                className={
                  p.highlight
                    ? "gap-0 border-primary/45 py-0 shadow-[var(--shadow-lift)] ring-1 ring-primary/20"
                    : "gap-0 py-0 shadow-[var(--shadow-card)]"
                }
              >
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {p.name}
                    </h3>
                    {p.highlight ? <Badge>Most popular</Badge> : null}
                  </div>
                  <p className="num mt-4 text-3xl font-semibold text-foreground">{p.price}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{p.note}</p>
                  <ul className="mt-5 space-y-2">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-foreground/85">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="mt-6 w-full"
                    variant={p.highlight ? "default" : "outline"}
                    asChild
                  >
                    <Link to={authed ? "/settings" : "/register"}>
                      {authed ? `Upgrade to ${p.name}` : `Choose ${p.name}`}
                    </Link>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-b border-border">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">FAQ</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              Questions, answered
            </h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={f.q} value={`item-${i}`}>
                <AccordionTrigger className="text-left text-sm font-semibold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="hero-mesh pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto w-full max-w-4xl px-4 py-16 text-center md:px-6 md:py-20">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/25 mx-auto">
            <Zap className="size-5" aria-hidden />
          </span>
          <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            Turn last month&apos;s spreadsheet into next month&apos;s plan
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Create an account and load a sales export, or walk through the full demo workspace with
            realistic sample data.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {authed ? (
              <Button size="lg" asChild>
                <Link to="/dashboard">Open Workspace</Link>
              </Button>
            ) : (
              <>
                <Button size="lg" asChild>
                  <Link to="/register">Get started free</Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => openDemoPreview("user")}
                >
                  <Play className="mr-2 size-4 text-primary" /> Watch Demo Preview
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      <footer className="bg-background">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <BrandMark />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-muted-foreground">
              A final-year software engineering project: AI business intelligence and predictive
              analytics for small and medium enterprises.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <Link to={authed ? "/dashboard" : "/login"} className="transition-colors hover:text-foreground">
              Dashboard
            </Link>
            <Link to={authed ? "/data" : "/login"} className="transition-colors hover:text-foreground">
              Data
            </Link>
            <Link to={authed ? "/predictions" : "/login"} className="transition-colors hover:text-foreground">
              Predictions
            </Link>
            <Link to={authed ? "/settings" : "/login"} className="transition-colors hover:text-foreground">
              {authed ? "Settings" : "Sign in"}
            </Link>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground md:px-6">
            <p>© {new Date().getFullYear()} Lumen BI. Commercial SaaS Platform & FYP Evaluation.</p>
            <p className="inline-flex items-center gap-1.5">
              <Database className="size-3.5 text-emerald-500" aria-hidden /> Flask ML Engine & MongoDB Atlas connected
            </p>
          </div>
        </div>
      </footer>

      <DemoPreviewModal
        open={demoModalOpen}
        onOpenChange={setDemoModalOpen}
        initialMode={demoModalMode}
        durationSeconds={12}
      />
    </div>
  );
}
