import { apiRequest, clearAuth, setAuthToken, getAuthToken } from "./api-client";

const KEY = "lumen-demo-session";
const USER_KEY = "ai_bi_user";
const PREFS_KEY = "lumen_user_preferences";

export interface MockSession {
  fullName: string;
  email: string;
  businessName: string;
  role: "User" | "Admin" | "owner" | "admin";
  plan?: string;
  token?: string;
  preferences?: {
    theme?: string;
    weeklySummaryEmail?: boolean;
    forecastReadyAlerts?: boolean;
    dataQualityWarnings?: boolean;
    unusualActivityAlerts?: boolean;
    defaultModel?: string;
    defaultHorizon?: number;
    currency?: string;
  };
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: "User" | "Admin";
    companyName?: string;
    plan?: string;
    subscriptionPlan?: string;
    preferences?: any;
    createdAt?: string;
  };
}

const DEFAULT_SESSION: MockSession = {
  fullName: "Alex Mensah",
  email: "alex@brightlane.co",
  businessName: "Brightlane Trading Ltd",
  role: "User",
  plan: "Free",
};

/**
 * Synchronous JWT validity verification
 */
export function isTokenValid(token: string | null): boolean {
  if (!token || typeof token !== "string") return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[1]) return false;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const decoded = JSON.parse(jsonPayload);
    if (decoded.exp && Date.now() >= decoded.exp * 1000) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isAuthenticated(): boolean {
  const token = getAuthToken();
  return isTokenValid(token);
}

export function readDemoSession(): MockSession {
  if (typeof window === "undefined") return DEFAULT_SESSION;
  try {
    const token = getAuthToken();
    const tokenOk = isTokenValid(token);
    const rawUser = window.localStorage.getItem(USER_KEY);
    
    if (rawUser) {
      const u = JSON.parse(rawUser);
      const normalizedRole: "User" | "Admin" =
        u.role === "Admin" || u.role === "admin" ? "Admin" : "User";
      const session: MockSession = {
        fullName: u.name || DEFAULT_SESSION.fullName,
        email: u.email || DEFAULT_SESSION.email,
        businessName: u.companyName || u.company || DEFAULT_SESSION.businessName,
        role: normalizedRole,
        plan: u.subscriptionPlan || u.plan || "Free",
        preferences: u.preferences,
      };
      if (tokenOk && token) session.token = token;
      return session;
    }

    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockSession;
      const normalizedRole: "User" | "Admin" =
        parsed.role === "Admin" || (parsed.role as any) === "admin" ? "Admin" : "User";
      const session: MockSession = {
        ...DEFAULT_SESSION,
        ...parsed,
        role: normalizedRole,
      };
      const activeToken = token || parsed.token;
      if (tokenOk && activeToken) session.token = activeToken;
      return session;
    }

    const defaultRes: MockSession = { ...DEFAULT_SESSION };
    if (tokenOk && token) defaultRes.token = token;
    return defaultRes;
  } catch {
    return DEFAULT_SESSION;
  }
}

export function getUserCurrency(): string {
  if (typeof window === "undefined") return "USD";
  try {
    const rawPrefs = window.localStorage.getItem(PREFS_KEY);
    if (rawPrefs) {
      const p = JSON.parse(rawPrefs);
      if (p.currency) return p.currency;
    }
    const session = readDemoSession();
    if (session.preferences?.currency) return session.preferences.currency;
  } catch {}
  return "USD";
}

export function saveAuthSession(authData: AuthResponse): void {
  if (typeof window === "undefined") return;
  // Clear any existing session keys to eliminate role or user leak across accounts
  clearAuth();

  if (authData.token) {
    setAuthToken(authData.token);
  }

  // Strictly sanitize role so standard users never retain or display Admin
  const normalizedRole: "User" | "Admin" =
    authData.user.role === "Admin" || (authData.user.role as any) === "admin"
      ? "Admin"
      : "User";

  const sanitizedUser = {
    ...authData.user,
    role: normalizedRole,
  };

  window.localStorage.setItem(USER_KEY, JSON.stringify(sanitizedUser));
  if (authData.user.preferences) {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(authData.user.preferences));
  }
  const session: MockSession = {
    fullName: authData.user.name,
    email: authData.user.email,
    businessName: authData.user.companyName || "SME Workspace",
    role: normalizedRole,
    plan: authData.user.subscriptionPlan || authData.user.plan || "Free",
    preferences: authData.user.preferences,
    token: authData.token,
  };
  window.localStorage.setItem(KEY, JSON.stringify(session));
}

export function updateDemoSession(partial: Partial<MockSession>): void {
  if (typeof window === "undefined") return;
  try {
    const current = readDemoSession();
    const updated = { ...current, ...partial };
    window.localStorage.setItem(KEY, JSON.stringify(updated));
    const rawUser = window.localStorage.getItem(USER_KEY);
    if (rawUser) {
      const u = JSON.parse(rawUser);
      if (partial.plan) {
        u.plan = partial.plan;
        u.subscriptionPlan = partial.plan;
      }
      if (partial.role) u.role = partial.role;
      window.localStorage.setItem(USER_KEY, JSON.stringify(u));
    }
  } catch {}
}

export async function signInDemo(partial: Partial<MockSession> = {}): Promise<MockSession> {
  const role = partial.role || "User";
  try {
    const data = await apiRequest<AuthResponse>("/api/auth/demo", {
      method: "POST",
      body: JSON.stringify({ role }),
    });
    if (data?.token && data?.user) {
      saveAuthSession(data);
      const session: MockSession = {
        fullName: data.user.name,
        email: data.user.email,
        businessName: data.user.companyName || "Brightlane Trading Ltd",
        role: data.user.role as any,
        plan: data.user.subscriptionPlan || "Enterprise",
        token: data.token,
        preferences: data.user.preferences,
      };
      return session;
    }
  } catch (err) {
    console.warn("Backend demo login failed, falling back to local demo credentials:", err);
  }

  // Fallback if backend is offline
  const dummyPayload = {
    id: "demo_evaluator_" + Date.now(),
    role: partial.role || "User",
    email: partial.email || (role === "Admin" ? "admin@lumenbi.com" : "alex@brightlane.co"),
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600, // 7 days valid
  };
  const dummyToken = `demo.${btoa(JSON.stringify(dummyPayload))}.signature`;

  const session: MockSession = {
    ...DEFAULT_SESSION,
    token: dummyToken,
    ...partial,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY, JSON.stringify(session));
    window.localStorage.setItem(
      USER_KEY,
      JSON.stringify({
        id: dummyPayload.id,
        name: session.fullName,
        email: session.email,
        role: session.role,
        companyName: session.businessName,
        plan: session.plan || (session.role === "Admin" ? "Enterprise" : "Free"),
        subscriptionPlan: session.plan || (session.role === "Admin" ? "Enterprise" : "Free"),
      })
    );
    setAuthToken(dummyToken);
  }
  return session;
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  saveAuthSession(data);
  return data;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
  role?: "User" | "Admin";
  companyName?: string;
}): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  saveAuthSession(data);
  return data;
}

export async function googleLogin(payload: {
  credential?: string;
  email?: string;
  name?: string;
  googleId?: string;
}): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  saveAuthSession(data);
  return data;
}

export async function requestPasswordReset(email: string): Promise<{ message: string; resetToken?: string }> {
  return await apiRequest("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordWithToken(
  token: string,
  password: string
): Promise<{ message: string }> {
  return await apiRequest("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export function signOutDemo() {
  clearAuth();
}