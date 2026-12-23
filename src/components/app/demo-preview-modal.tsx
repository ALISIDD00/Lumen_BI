import { useEffect, useState, useRef, useCallback } from "react";
import { X, Shield, User, Clock, Sparkles, Eye, ArrowRight, Play, Pause } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DemoMode = "user" | "admin";

export interface DemoPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: DemoMode;
  /** Duration in seconds to display modal before auto-closing (defaults to 12s) */
  durationSeconds?: number;
}

export function DemoPreviewModal({
  open,
  onOpenChange,
  initialMode = "user",
  durationSeconds = 12,
}: DemoPreviewModalProps) {
  const [activeMode, setActiveMode] = useState<DemoMode>(initialMode);
  const [timeLeftMs, setTimeLeftMs] = useState(durationSeconds * 1000);
  const [isPaused, setIsPaused] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const totalMs = durationSeconds * 1000;

  // Sync mode when initialMode changes or modal opens
  useEffect(() => {
    if (open) {
      setActiveMode(initialMode);
      setTimeLeftMs(durationSeconds * 1000);
      setIsPaused(false);
      setIsClosing(false);
    }
  }, [open, initialMode, durationSeconds]);

  // Handle smooth close with exit animation
  const handleClose = useCallback(() => {
    setIsClosing(true);
    const timeout = setTimeout(() => {
      onOpenChange(false);
      setIsClosing(false);
    }, 200);
    return () => clearTimeout(timeout);
  }, [onOpenChange]);

  // Countdown timer logic
  useEffect(() => {
    if (!open || isClosing) return;

    if (timeLeftMs <= 0) {
      handleClose();
      return;
    }

    if (isPaused) return;

    const interval = 50; // 50ms tick for fluid progress bar
    timerRef.current = setInterval(() => {
      setTimeLeftMs((prev) => {
        const next = prev - interval;
        if (next <= 0) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return next;
      });
    }, interval);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [open, isPaused, isClosing, timeLeftMs, handleClose]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, handleClose]);

  // Prevent background scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  const progressPercent = Math.max(0, Math.min(100, (timeLeftMs / totalMs) * 100));
  const secondsDisplay = Math.ceil(timeLeftMs / 1000);

  const isUser = activeMode === "user";
  const imageSrc = isUser ? "/user_demo_img.png" : "/admin_demo_img.png";
  const title = isUser
    ? "Interactive SME Workspace Demo"
    : "Platform Administrator Control Console";
  const subtitle = isUser
    ? "Explore real-time revenue velocity, ML forecasts, automated anomaly alerts, and dataset analytics."
    : "Centralized governance over workspaces, machine learning pipelines, system health, and audit logs.";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-preview-title"
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6",
        "bg-black/75 backdrop-blur-md transition-opacity duration-200",
        isClosing ? "opacity-0" : "opacity-100"
      )}
      onClick={(e) => {
        // Backdrop click to dismiss
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        className={cn(
          "relative flex flex-col w-full max-w-5xl max-h-[92vh] overflow-hidden",
          "rounded-2xl border border-border/80 bg-card/95 text-foreground shadow-2xl shadow-black/50 backdrop-blur-xl",
          "transition-all duration-200 ease-out",
          isClosing
            ? "scale-95 opacity-0 translate-y-2"
            : "scale-100 opacity-100 translate-y-0 animate-in zoom-in-95"
        )}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Progress bar countdown across modal top edge */}
        <div className="relative h-1 w-full bg-muted/40 overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-75 ease-linear",
              progressPercent > 35
                ? "bg-gradient-to-r from-primary to-forecast"
                : "bg-amber-500"
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-3.5 bg-elevated/40">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "grid size-9 place-items-center rounded-xl ring-1 transition-colors",
                isUser
                  ? "bg-primary/15 text-primary ring-primary/30"
                  : "bg-forecast/15 text-forecast ring-forecast/30"
              )}
            >
              {isUser ? <User className="size-4" /> : <Shield className="size-4" />}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="demo-preview-title" className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                  {title}
                </h3>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] uppercase font-mono tracking-wider font-semibold px-1.5 py-0",
                    isUser
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-forecast/40 bg-forecast/10 text-forecast"
                  )}
                >
                  {isUser ? "SME Demo" : "Admin Demo"}
                </Badge>
              </div>
              <p className="hidden text-xs text-muted-foreground sm:block">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode Switcher Tabs */}
            <div className="flex items-center rounded-lg border border-border bg-background/80 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setActiveMode("user");
                  setTimeLeftMs(durationSeconds * 1000);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all",
                  isUser
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <User className="size-3" />
                <span className="hidden xs:inline">User View</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode("admin");
                  setTimeLeftMs(durationSeconds * 1000);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all",
                  !isUser
                    ? "bg-forecast text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Shield className="size-3" />
                <span className="hidden xs:inline">Admin View</span>
              </button>
            </div>

            {/* Countdown timer badge */}
            <Badge
              variant="outline"
              className={cn(
                "hidden sm:flex items-center gap-1 text-[11px] font-mono border-border bg-background/50",
                isPaused && "border-amber-500/40 text-amber-500"
              )}
              title={isPaused ? "Timer paused while hovering" : "Auto-dismissing timer"}
            >
              {isPaused ? (
                <>
                  <Pause className="size-2.5 text-amber-500" />
                  <span>Paused</span>
                </>
              ) : (
                <>
                  <Clock className="size-2.5 text-muted-foreground" />
                  <span>{secondsDisplay}s</span>
                </>
              )}
            </Badge>

            {/* Close Button */}
            <button
              type="button"
              onClick={handleClose}
              className="grid size-8 place-items-center rounded-lg border border-border bg-background/80 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="Close demo preview modal"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Modal Body / Image Viewer */}
        <div className="relative flex-1 overflow-auto bg-muted/20 p-2 sm:p-4">
          <div className="relative mx-auto flex items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background shadow-inner">
            <img
              src={imageSrc}
              alt={isUser ? "Lumen BI SME Workspace Interface" : "Lumen BI Platform Admin Interface"}
              className="max-h-[62vh] w-auto max-w-full object-contain transition-transform duration-300 hover:scale-[1.01]"
              loading="eager"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-elevated/40 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-primary shrink-0" />
            <span className="line-clamp-1">
              {isUser
                ? "Live Scikit-learn predictions, executive AI reporting, and dataset anomaly detection active."
                : "Multi-tenant tenant controls, model execution logs, and granular role assignments."}
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[11px] text-muted-foreground">
              {isPaused ? "Hovering (timer paused)" : `Auto-closing in ${secondsDisplay}s`}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={handleClose}
              className="h-7 text-xs font-medium"
            >
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
