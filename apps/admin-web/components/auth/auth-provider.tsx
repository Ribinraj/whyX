"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AuthSession } from "@/lib/types";
import {
  applyRefreshTokens,
  hasPermission,
  normalizeAdminProfile,
  normalizeStoredAuthSession,
} from "@/lib/auth";
import { api, configureApiAuthLifecycle } from "@/lib/api";

const STORAGE_KEY = "whyx.admin.session.v1";

interface AuthContextValue {
  session: AuthSession | null;
  ready: boolean;
  signIn: (session: AuthSession) => void;
  signOut: () => Promise<void>;
  can: (permission?: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const sessionRef = useRef<AuthSession | null>(null);
  const revisionRef = useRef(0);

  const storeSession = useCallback((nextSession: AuthSession) => {
    revisionRef.current += 1;
    sessionRef.current = nextSession;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  const clearSession = useCallback(() => {
    revisionRef.current += 1;
    sessionRef.current = null;
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const refreshAccessToken = useCallback(async (expiredAccessToken: string): Promise<string | null> => {
    const current = sessionRef.current;
    if (!current) return null;
    if (current.accessToken !== expiredAccessToken) return current.accessToken;
    const revision = revisionRef.current;
    try {
      const payload = await api.post<unknown>("/auth/refresh", { refreshToken: current.refreshToken });
      const refreshed = applyRefreshTokens(current, payload);
      if (!refreshed || revisionRef.current !== revision) return null;
      storeSession(refreshed);
      return refreshed.accessToken;
    } catch {
      if (revisionRef.current === revision) clearSession();
      return null;
    }
  }, [clearSession, storeSession]);

  useEffect(
    () =>
      configureApiAuthLifecycle({
        refreshAccessToken,
        onAuthenticationFailure: clearSession,
      }),
    [clearSession, refreshAccessToken],
  );

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const stored = raw ? normalizeStoredAuthSession(JSON.parse(raw) as unknown) : null;
        if (!stored) {
          clearSession();
          return;
        }
        revisionRef.current += 1;
        sessionRef.current = stored;
        const profilePayload = await api.request<unknown>("/auth/me", { token: stored.accessToken });
        if (!active) return;
        const user = normalizeAdminProfile(profilePayload);
        const validatedSession = sessionRef.current;
        if (!user || !validatedSession) {
          clearSession();
          return;
        }
        storeSession({ ...validatedSession, user });
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setReady(true);
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [clearSession, storeSession]);

  const signIn = useCallback((nextSession: AuthSession) => {
    storeSession(nextSession);
  }, [storeSession]);

  const signOut = useCallback(async () => {
    const refreshToken = sessionRef.current?.refreshToken;
    clearSession();
    if (!refreshToken) return;
    try {
      await api.post("/auth/logout", { refreshToken });
    } catch {
      // Local credentials are already gone. A failed revocation remains visible
      // to server monitoring and the short-lived access token is not retained.
    }
  }, [clearSession]);

  const can = useCallback(
    (permission?: string) => hasPermission(session, permission),
    [session],
  );

  const value = useMemo(
    () => ({ session, ready, signIn, signOut, can }),
    [session, ready, signIn, signOut, can],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

export function PermissionGate({
  permission,
  children,
  fallback = null,
}: {
  permission?: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { can } = useAuth();
  return can(permission) ? children : fallback;
}
