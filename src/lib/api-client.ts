const rawApiUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:5000";
const API_BASE = String(rawApiUrl).trim().replace(/\/+$/, "");

/**
 * Cold-start connection check for Render / Cloudflare / local backend
 */
export async function checkBackendConnection(): Promise<{ healthy: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { method: "GET" });
    if (res.ok) {
      return { healthy: true, message: "Connected to Lumen BI backend." };
    }
    return { healthy: false, message: `Backend responded with HTTP ${res.status}.` };
  } catch (err: any) {
    return {
      healthy: false,
      message: "Backend is currently unreachable (waking from cold start or offline).",
    };
  }
}

export const getAuthToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("ai_bi_token");
};

export const setAuthToken = (token: string): void => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("ai_bi_token", token);
};

export const clearAuth = (): void => {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("ai_bi_token");
  window.localStorage.removeItem("ai_bi_user");
  window.localStorage.removeItem("lumen-demo-session");
  window.localStorage.removeItem("lumen_user_preferences");
  window.localStorage.removeItem("lumen_active_dataset_id");
};

// Inactivity session timeout monitor (30 minutes)
let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

export function resetInactivityTimer(): void {
  if (typeof window === "undefined") return;
  if (inactivityTimer) clearTimeout(inactivityTimer);

  const token = getAuthToken();
  const isAuthPage = window.location.pathname.includes("/login") || window.location.pathname.includes("/register");

  if (token && !isAuthPage) {
    inactivityTimer = setTimeout(() => {
      clearAuth();
      window.location.href = "/login?expired=inactivity";
    }, INACTIVITY_TIMEOUT_MS);
  }
}

if (typeof window !== "undefined") {
  ["mousedown", "keydown", "scroll", "touchstart"].forEach((event) => {
    window.addEventListener(event, resetInactivityTimer);
  });
  resetInactivityTimer();
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const fullUrl = `${API_BASE}${cleanEndpoint}`;

  let response: Response;
  try {
    response = await fetch(fullUrl, {
      ...options,
      headers,
    });
  } catch (netErr: any) {
    console.warn(`[Network] Failed to reach backend at ${fullUrl}:`, netErr.message);
    throw new Error(
      "Unable to connect to the Lumen BI backend server. It may be waking up from a cold start or temporarily offline. Please retry in a few seconds."
    );
  }

  // Handle expired or invalid tokens (skip on login/register endpoints)
  if (response.status === 401) {
    const isAuthEndpoint = cleanEndpoint.includes("/api/auth/login") || cleanEndpoint.includes("/api/auth/register");
    if (!isAuthEndpoint) {
      clearAuth();
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        window.location.href = "/login?expired=true";
      }
      throw new Error("Session expired. Please log in again.");
    }
  }

  const contentType = response.headers.get("content-type") || "";
  let data: any = null;
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMsg = data?.error || data?.message || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  return data;
}

export { API_BASE };
