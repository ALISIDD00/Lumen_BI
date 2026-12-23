import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles, Shield, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AuthShell } from "@/components/app/shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DemoPreviewModal, type DemoMode } from "@/components/app/demo-preview-modal";
import { loginUser, signInDemo, googleLogin } from "@/lib/mock-auth";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className || "size-4"} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — Lumen BI" },
      { name: "description", content: "Sign in to your Lumen BI analytics workspace." },
      { property: "og:title", content: "Sign in — Lumen BI" },
      { property: "og:description", content: "Access your dashboards, forecasts and reports." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoModalMode, setDemoModalMode] = useState<DemoMode>("user");

  const openDemoPreview = (mode: DemoMode) => {
    setDemoModalMode(mode);
    setDemoModalOpen(true);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!email || !password) {
      setErrorMessage("Please enter both email and password.");
      toast.error("Please enter both email and password.");
      return;
    }

    setBusy(true);

    try {
      // Clear react-query cache before authenticating new user
      queryClient.clear();
      const auth = await loginUser(email, password);
      toast.success(`Welcome back, ${auth.user.name}!`);

      if (auth.user.role === "Admin") {
        void router.navigate({ to: "/admin" });
      } else {
        void router.navigate({ to: "/dashboard" });
      }
    } catch (err: any) {
      console.error("Login attempt failed:", err.message);
      const msg = err.message || "Invalid email or password. Please verify your credentials.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      const defaultGoogleEmail = "evaluator.alex@gmail.com";
      const googleEmail = window.prompt("Enter your Google Account email for Direct Gmail SSO:", defaultGoogleEmail);
      if (!googleEmail) {
        setBusy(false);
        return;
      }
      queryClient.clear();
      const namePart = googleEmail.split("@")[0] || "User";
      const auth = await googleLogin({
        email: googleEmail,
        name: namePart.replace(/[._]/g, " "),
        googleId: `google_oauth_${Date.now()}`,
      });
      toast.success(`Google authentication successful! Signed in as ${auth.user.email}`);
      void router.navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message || "Google authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoAccess = async (role: "User" | "Admin") => {
    setBusy(true);
    try {
      queryClient.clear();
      await signInDemo({
        fullName: role === "Admin" ? "System Administrator" : "Alex Mensah",
        email: role === "Admin" ? "admin@lumenbi.com" : "alex@brightlane.co",
        role,
      });
      toast.info(`Signed in via Evaluator Live Demo (${role} Mode)`);
      if (role === "Admin") {
        void router.navigate({ to: "/admin" });
      } else {
        void router.navigate({ to: "/dashboard" });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to start demo session");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Sign In"
      description="Access your live business intelligence workspace and predictive models."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <Button
        type="button"
        variant="outline"
        className="w-full flex items-center justify-center gap-2 mb-4 h-10 border-border bg-elevated hover:bg-elevated/80"
        onClick={handleGoogleSignIn}
        disabled={busy}
      >
        <GoogleIcon className="size-4 shrink-0" />
        <span className="font-medium text-foreground text-sm">Continue with Google</span>
      </Button>

      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-[11px] uppercase tracking-wider text-muted-foreground">
          <span className="bg-card px-2">or continue with email</span>
        </div>
      </div>

      <form className="space-y-4" onSubmit={handleLogin}>
        {errorMessage && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive font-medium leading-relaxed">
            {errorMessage}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="name@company.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="remember" defaultChecked />
          <Label htmlFor="remember" className="text-sm font-normal text-muted-foreground">
            Keep me signed in
          </Label>
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign In to Workspace"}
        </Button>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className="bg-card px-2">FYP Evaluator Quick Access</span>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-1/2 text-xs"
            onClick={() => openDemoPreview("user")}
          >
            <User className="mr-1.5 size-3.5 text-primary" /> Demo SME User
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-1/2 text-xs"
            onClick={() => openDemoPreview("admin")}
          >
            <Shield className="mr-1.5 size-3.5 text-forecast" /> Demo Admin
          </Button>
        </div>
      </form>

      <DemoPreviewModal
        open={demoModalOpen}
        onOpenChange={setDemoModalOpen}
        initialMode={demoModalMode}
        durationSeconds={12}
      />
    </AuthShell>
  );
}
