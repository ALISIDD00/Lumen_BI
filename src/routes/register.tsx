import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Check, X } from "lucide-react";

import { AuthShell } from "@/components/app/shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DemoPreviewModal, type DemoMode } from "@/components/app/demo-preview-modal";
import { registerUser, signInDemo, googleLogin } from "@/lib/mock-auth";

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

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create an account — Lumen BI" },
      {
        name: "description",
        content: "Create a Lumen BI workspace and start forecasting your sales in minutes.",
      },
      { property: "og:title", content: "Create an account — Lumen BI" },
      {
        property: "og:description",
        content: "Set up your business workspace for dashboards and predictive analytics.",
      },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    fullName: "",
    businessName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "User" as "User" | "Admin",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoModalMode, setDemoModalMode] = useState<DemoMode>("user");

  const set = (key: keyof typeof form) => (value: any) => {
    setErrorMessage(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  // Password strength criteria matching backend validation regex
  const passwordCriteria = {
    minLength: form.password.length >= 8,
    hasUpper: /[A-Z]/.test(form.password),
    hasLower: /[a-z]/.test(form.password),
    hasNumber: /[0-9]/.test(form.password),
    hasSpecial: /[^A-Za-z0-9]/.test(form.password),
  };

  const isPasswordValid = Object.values(passwordCriteria).every(Boolean);
  // Confirm password match check
  const passwordsMatch = form.password.length > 0 && form.password === form.confirmPassword;
  const isFormValid = isPasswordValid && passwordsMatch && form.fullName.trim() && form.email.trim();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setBusy(true);
    setErrorMessage(null);

    try {
      queryClient.clear();
      const auth = await registerUser({
        name: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        companyName: form.businessName.trim(),
      });

      toast.success(`Account created successfully! Welcome, ${auth.user.name}`);
      if (auth.user.role === "Admin") {
        void router.navigate({ to: "/admin" });
      } else {
        void router.navigate({ to: "/dashboard" });
      }
    } catch (err: any) {
      console.error("API registration failed:", err.message);
      const msg = err.message || "Failed to create account. Please check your details and try again.";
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
      const googleEmail = window.prompt("Enter your Google Account email for Direct Workspace Registration:", defaultGoogleEmail);
      if (!googleEmail) {
        setBusy(false);
        return;
      }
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

  return (
    <AuthShell
      title="Create your workspace"
      description="Set up an enterprise-grade workspace for your business analytics."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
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
          <span className="bg-card px-2">or register with email</span>
        </div>
      </div>

      <form className="space-y-4" onSubmit={handleRegister}>
        {errorMessage && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive font-medium leading-relaxed">
            {errorMessage}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              required
              placeholder="Alex Mensah"
              value={form.fullName}
              onChange={(e) => set("fullName")(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="businessName">Business name</Label>
            <Input
              id="businessName"
              required
              placeholder="Brightlane Trading"
              value={form.businessName}
              onChange={(e) => set("businessName")(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="email">Work email</Label>
            <Input
              id="email"
              type="email"
              required
              placeholder="you@company.com"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role">Platform Role</Label>
            <Select value={form.role} onValueChange={(val) => set("role")(val as "User" | "Admin")}>
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="User">User (SME Business Owner)</SelectItem>
                <SelectItem value="Admin">Admin (Platform Administrator)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Password Field with Toggle */}
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              placeholder="e.g. Secure@123"
              value={form.password}
              onChange={(e) => set("password")(e.target.value)}
              autoComplete="new-password"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password Validation Checklist */}
          {form.password.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
              <span className={`flex items-center gap-1 ${passwordCriteria.minLength ? "text-emerald-600" : "text-muted-foreground"}`}>
                {passwordCriteria.minLength ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} 8+ characters
              </span>
              <span className={`flex items-center gap-1 ${passwordCriteria.hasUpper ? "text-emerald-600" : "text-muted-foreground"}`}>
                {passwordCriteria.hasUpper ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} Uppercase letter
              </span>
              <span className={`flex items-center gap-1 ${passwordCriteria.hasLower ? "text-emerald-600" : "text-muted-foreground"}`}>
                {passwordCriteria.hasLower ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} Lowercase letter
              </span>
              <span className={`flex items-center gap-1 ${passwordCriteria.hasNumber ? "text-emerald-600" : "text-muted-foreground"}`}>
                {passwordCriteria.hasNumber ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} Number (0-9)
              </span>
              <span className={`col-span-2 flex items-center gap-1 ${passwordCriteria.hasSpecial ? "text-emerald-600" : "text-muted-foreground"}`}>
                {passwordCriteria.hasSpecial ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} Special character (e.g. !@#$)
              </span>
            </div>
          )}
        </div>

        {/* Confirm Password Field with Toggle */}
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm Password</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              required
              value={form.confirmPassword}
              onChange={(e) => set("confirmPassword")(e.target.value)}
              autoComplete="new-password"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.confirmPassword.length > 0 && !passwordsMatch && (
            <p className="text-xs text-destructive">Passwords do not match.</p>
          )}
        </div>

        <div className="flex items-start gap-2">
          <Checkbox id="terms" required className="mt-0.5" defaultChecked />
          <Label htmlFor="terms" className="text-sm font-normal leading-snug text-muted-foreground">
            I agree to platform terms and verify real-time predictive data integration.
          </Label>
        </div>

        <Button type="submit" className="w-full" disabled={busy || !isFormValid}>
          {busy ? "Creating workspace…" : "Create account"}
        </Button>

        <div className="relative my-3">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className="bg-card px-2">FYP Evaluator Live Demo</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full text-xs"
          onClick={() => {
            setDemoModalMode("user");
            setDemoModalOpen(true);
          }}
        >
          Try Live Demo Preview
        </Button>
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