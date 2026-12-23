import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AppShell, BrandMark } from "@/components/app/shell";
import { getAuthToken, clearAuth } from "@/lib/api-client";
import { isTokenValid } from "@/lib/mock-auth";

export const Route = createFileRoute("/_shell")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const token = getAuthToken();
    if (!token || !isTokenValid(token)) {
      clearAuth();
      throw redirect({
        to: "/login",
      });
    }
  },
  component: ShellLayout,
});

function ShellLayout() {
  const [hydrated, setHydrated] = useState(() => {
    if (typeof window === "undefined") return false;
    const token = getAuthToken();
    return Boolean(token && isTokenValid(token));
  });

  useEffect(() => {
    const token = getAuthToken();
    if (!token || !isTokenValid(token)) {
      clearAuth();
      window.location.href = "/login";
      return;
    }
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return null;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
