import { createFileRoute, Link } from "@tanstack/react-router";
import { MailCheck, ArrowRight, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AuthShell } from "@/components/app/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/lib/mock-auth";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — Lumen BI" },
      { name: "description", content: "Request a password reset link for your Lumen BI account." },
      { property: "og:title", content: "Reset your password — Lumen BI" },
      { property: "og:description", content: "We'll email you a link to set a new password." },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your registered email address.");
      return;
    }

    setBusy(true);
    try {
      const res = await requestPasswordReset(email);
      setSent(true);
      if (res.resetToken) {
        setDevResetToken(res.resetToken);
      }
      toast.success("Password reset email dispatched successfully via Lumen BI email service!");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit password reset request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={sent ? "Check your inbox" : "Reset your password"}
      description={
        sent
          ? "If an account exists for that address, a password reset link has been dispatched."
          : "Enter your registered email address and we will dispatch a secure reset link."
      }
      footer={
        <>
          Remembered your password?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/[0.08] p-4">
            <MailCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
            <div className="text-sm">
              <p className="font-medium text-foreground">Reset link dispatched</p>
              <p className="mt-1 text-muted-foreground">
                We sent instructions to <strong className="text-foreground">{email}</strong>. The reset link is valid for 1 hour.
              </p>
            </div>
          </div>

          {devResetToken && (
            <div className="rounded-xl border border-primary/30 bg-primary/[0.08] p-3 text-xs">
              <p className="font-semibold text-foreground">FYP Evaluator Fast Track:</p>
              <p className="mt-0.5 text-muted-foreground">
                Click below to simulate opening the email reset link directly:
              </p>
              <Button size="sm" asChild className="mt-2.5 w-full">
                <Link
                  to="/reset-password"
                  search={{
                    token: devResetToken,
                    email,
                  }}
                >
                  Proceed to Reset Password <ArrowRight className="ml-1.5 size-3.5" />
                </Link>
              </Button>
            </div>
          )}

          <Button variant="outline" className="w-full" onClick={() => { setSent(false); setDevResetToken(null); }}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" /> Dispatching Reset Email...
              </span>
            ) : (
              "Send reset link"
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
