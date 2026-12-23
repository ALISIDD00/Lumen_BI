import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Check, X, ShieldCheck, Loader2 } from "lucide-react";

import { AuthShell } from "@/components/app/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordWithToken } from "@/lib/mock-auth";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      token: (search["token"] as string) || "",
      email: (search["email"] as string) || "",
    };
  },
  head: () => ({
    meta: [
      { title: "Set New Password — Lumen BI" },
      { name: "description", content: "Choose a secure new password for your Lumen BI workspace account." },
      { property: "og:title", content: "Set New Password — Lumen BI" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const router = useRouter();
  const search = Route.useSearch();
  const token = search.token || "";
  const email = search.email || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  // Password criteria matching backend regex exactly
  const criteria = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const isPasswordValid = Object.values(criteria).every(Boolean);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const canSubmit = Boolean(token) && isPasswordValid && passwordsMatch && !busy;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast.error("Password reset token is missing. Please request a new reset link.");
      return;
    }
    if (!canSubmit) return;

    setBusy(true);
    try {
      const res = await resetPasswordWithToken(token, password);
      toast.success(res.message || "Password reset successfully!");
      void router.navigate({ to: "/login" });
    } catch (err: any) {
      toast.error(err.message || "Failed to reset password. Link may have expired.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create new password"
      description={email ? `Set a new secure password for ${email}.` : "Choose a new strong password for your workspace."}
      footer={
        <>
          Remember your password?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {!token ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-destructive/30 bg-destructive/[0.08] p-4 text-sm text-destructive">
            <p className="font-semibold">Missing or Invalid Reset Token</p>
            <p className="mt-1 text-xs text-muted-foreground">
              This password reset link is invalid or incomplete. Please request a new one from the forgot password screen.
            </p>
          </div>
          <Button asChild className="w-full">
            <Link to="/forgot-password">Request New Reset Link</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="password">New Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* Live password requirements checklist */}
          <div className="rounded-lg border border-border bg-elevated/40 p-3 text-xs space-y-1.5">
            <p className="font-semibold text-foreground text-[11px] uppercase tracking-wider">
              Password Requirements
            </p>
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              <span className={`flex items-center gap-1 ${criteria.minLength ? "text-success" : "text-muted-foreground"}`}>
                {criteria.minLength ? <Check className="size-3" /> : <X className="size-3" />} At least 8 chars
              </span>
              <span className={`flex items-center gap-1 ${criteria.hasUpper ? "text-success" : "text-muted-foreground"}`}>
                {criteria.hasUpper ? <Check className="size-3" /> : <X className="size-3" />} One uppercase
              </span>
              <span className={`flex items-center gap-1 ${criteria.hasLower ? "text-success" : "text-muted-foreground"}`}>
                {criteria.hasLower ? <Check className="size-3" /> : <X className="size-3" />} One lowercase
              </span>
              <span className={`flex items-center gap-1 ${criteria.hasNumber ? "text-success" : "text-muted-foreground"}`}>
                {criteria.hasNumber ? <Check className="size-3" /> : <X className="size-3" />} One number
              </span>
              <span className={`col-span-2 flex items-center gap-1 ${criteria.hasSpecial ? "text-success" : "text-muted-foreground"}`}>
                {criteria.hasSpecial ? <Check className="size-3" /> : <X className="size-3" />} One special character
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm New Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              required
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
            {confirmPassword.length > 0 && !passwordsMatch && (
              <p className="text-[11px] text-destructive">Passwords do not match.</p>
            )}
            {passwordsMatch && (
              <p className="text-[11px] text-success flex items-center gap-1">
                <Check className="size-3" /> Passwords match
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={!canSubmit}>
            {busy ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" /> Updating Password...
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-4" /> Save New Password
              </span>
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
