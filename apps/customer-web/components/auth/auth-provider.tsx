"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { API_BASE_URL, clearStoredSession, getAuthenticatedCustomer, isTerminalSessionError } from "@/lib/api";
import { purgeLegacyCommercialRecords } from "@/lib/local-bookings";
import type { CustomerProfile } from "@/lib/types";

const STORAGE_KEY = "whyx-customer-profile-v1";
const ACCESS_KEY = "whyx-access-token-v1";
const REFRESH_KEY = "whyx-refresh-token-v1";
const CART_KEY = "whyx-api-cart-token-v1";
const SESSION_EXPIRED_EVENT = "whyx-session-expired";

export type AuthSessionStatus = "checking" | "authenticated" | "anonymous" | "expired" | "unavailable";

interface AuthContextValue {
  profile: CustomerProfile | null;
  hydrated: boolean;
  sessionStatus: AuthSessionStatus;
  revalidateSession: () => Promise<void>;
  signIn: (profile: CustomerProfile) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<AuthSessionStatus>("checking");
  const validationRun = useRef(0);

  const markExpired = useCallback(() => {
    validationRun.current += 1;
    setProfile(null);
    setSessionStatus("expired");
    setHydrated(true);
  }, []);

  const revalidateSession = useCallback(async () => {
    const run = ++validationRun.current;
    const cachedProfile = window.localStorage.getItem(STORAGE_KEY);
    const hasCredentials = Boolean(
      window.localStorage.getItem(ACCESS_KEY) || window.localStorage.getItem(REFRESH_KEY),
    );

    purgeLegacyCommercialRecords();
    window.localStorage.removeItem(STORAGE_KEY);
    setProfile(null);
    setSessionStatus("checking");
    setHydrated(false);

    if (!hasCredentials) {
      if (run !== validationRun.current) return;
      setSessionStatus(cachedProfile ? "expired" : "anonymous");
      setHydrated(true);
      return;
    }

    try {
      const liveProfile = await getAuthenticatedCustomer();
      if (run !== validationRun.current) return;
      setProfile(liveProfile);
      setSessionStatus("authenticated");
    } catch (error) {
      if (run !== validationRun.current) return;
      if (isTerminalSessionError(error)) {
        clearStoredSession();
        markExpired();
        return;
      }
      setSessionStatus("unavailable");
    } finally {
      if (run === validationRun.current) setHydrated(true);
    }
  }, [markExpired]);

  useEffect(() => {
    void revalidateSession();
    return () => { validationRun.current += 1; };
  }, [revalidateSession]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, markExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, markExpired);
  }, [markExpired]);

  const value = useMemo<AuthContextValue>(() => ({
    profile,
    hydrated,
    sessionStatus,
    revalidateSession,
    signIn(nextProfile) {
      validationRun.current += 1;
      purgeLegacyCommercialRecords();
      window.localStorage.removeItem(STORAGE_KEY);
      setProfile(nextProfile);
      setSessionStatus("authenticated");
      setHydrated(true);
    },
    signOut() {
      const refreshToken = window.localStorage.getItem(REFRESH_KEY);
      if (refreshToken) {
        void fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
          keepalive: true,
        }).catch(() => undefined);
      }
      validationRun.current += 1;
      clearStoredSession();
      window.localStorage.removeItem(CART_KEY);
      setProfile(null);
      setSessionStatus("anonymous");
      setHydrated(true);
    },
  }), [profile, hydrated, sessionStatus, revalidateSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
