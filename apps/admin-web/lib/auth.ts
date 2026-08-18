import type { AdminUser, AuthSession } from "@/lib/types";
import { isRecord } from "@/lib/utils";

export const DEFAULT_ADMIN_MOBILE = "7756873424";

const adminRoles = ["SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTS"] as const;

const rolePermissions: Record<string, string[]> = {
  ADMIN: [
    "dashboard.view",
    "bookings.read",
    "bookings.manage",
    "bookings.assign",
    "quotes.read",
    "quotes.manage",
    "catalogue.read",
    "catalogue.write",
    "locations.read",
    "locations.write",
    "workforce.read",
    "workforce.write",
    "customers.read",
    "customers.write",
    "payments.read",
    "payments.manage",
    "payments.reconcile",
    "payments.refund",
    "notifications.read",
    "notifications.manage",
    "users.read",
    "users.write",
    "audit.read",
    "settings.read",
    "settings.write",
  ],
  MANAGER: [
    "dashboard.view",
    "bookings.read",
    "bookings.manage",
    "bookings.assign",
    "quotes.read",
    "quotes.manage",
    "catalogue.read",
    "catalogue.write",
    "locations.read",
    "locations.write",
    "workforce.read",
    "workforce.write",
    "customers.read",
    "notifications.read",
    "audit.read",
  ],
  ACCOUNTS: [
    "dashboard.view",
    "bookings.read",
    "customers.read",
    "payments.read",
    "payments.manage",
    "payments.reconcile",
    "payments.refund",
    "notifications.read",
    "audit.read",
  ],
};

export function normalizeMobile(value: string): string {
  return value.replace(/\D/g, "").slice(-10);
}

export function isValidIndianMobile(value: string): boolean {
  return /^[6-9]\d{9}$/.test(normalizeMobile(value));
}

export function hasPermission(
  session: AuthSession | null,
  permission?: string,
): boolean {
  if (!session) return false;
  if (!permission) return true;
  const { role, permissions } = session.user;
  const inferredFromRole =
    permissions.length === 0 && (rolePermissions[role] ?? []).includes(permission);
  return (
    role === "SUPER_ADMIN" ||
    permissions.includes("*") ||
    permissions.includes(permission) ||
    inferredFromRole
  );
}

function normalizeUser(value: unknown): AdminUser | null {
  if (!isRecord(value)) return null;
  const permissions = Array.isArray(value.permissions)
    ? value.permissions.flatMap((item) => {
        if (typeof item === "string") return [item];
        if (isRecord(item) && typeof (item.key ?? item.code ?? item.name) === "string") {
          return [String(item.key ?? item.code ?? item.name)];
        }
        return [];
      })
    : [];
  const roles = Array.isArray(value.roles)
    ? value.roles.flatMap((item) => {
        if (typeof item === "string") return [item];
        if (isRecord(item)) {
          const nested = isRecord(item.role) ? item.role : item;
          return typeof nested.name === "string" ? [nested.name] : [];
        }
        return [];
      })
    : [];
  const role = String(
    value.role ?? adminRoles.find((candidate) => roles.includes(candidate)) ?? "",
  );
  if (!adminRoles.includes(role as (typeof adminRoles)[number])) return null;
  const mobile = String(value.mobile ?? value.mobileNumber ?? "");
  const id = String(value.id ?? value.userId ?? value.subject ?? "");
  if (!id || !isValidIndianMobile(mobile)) return null;
  return {
    id,
    name: String(value.name ?? value.fullName ?? "WhyX Admin"),
    mobile,
    role,
    permissions,
  };
}

export function normalizeAuthSession(payload: unknown): AuthSession | null {
  if (!isRecord(payload)) return null;
  const tokenPayload = isRecord(payload.tokens) ? payload.tokens : payload;
  const user = normalizeUser(payload.user ?? payload.admin ?? payload.principal);
  const accessToken = tokenPayload.accessToken ?? tokenPayload.token;
  const refreshToken = tokenPayload.refreshToken;
  const principal = isRecord(payload.principal) ? payload.principal : null;
  if (principal?.actorType !== undefined && principal.actorType !== "SYSTEM_USER") return null;
  if (!user || typeof accessToken !== "string" || !accessToken || typeof refreshToken !== "string" || !refreshToken) {
    return null;
  }
  return {
    accessToken,
    refreshToken,
    user,
    source: "api",
  };
}

export function normalizeStoredAuthSession(payload: unknown): AuthSession | null {
  if (!isRecord(payload) || payload.source !== "api") return null;
  const normalized = normalizeAuthSession({ tokens: payload, user: payload.user });
  if (!normalized) return null;
  // Browser storage is not an authorization source. Permissions are rebuilt from
  // the live profile/role after the token is validated.
  return { ...normalized, user: { ...normalized.user, permissions: [] } };
}

export function normalizeAdminProfile(payload: unknown): AdminUser | null {
  if (!isRecord(payload) || payload.actorType !== "SYSTEM_USER" || payload.status !== "ACTIVE") return null;
  return normalizeUser(payload);
}

export function applyRefreshTokens(session: AuthSession, payload: unknown): AuthSession | null {
  if (!isRecord(payload)) return null;
  const accessToken = payload.accessToken;
  const refreshToken = payload.refreshToken;
  if (typeof accessToken !== "string" || !accessToken || typeof refreshToken !== "string" || !refreshToken) return null;
  return { ...session, accessToken, refreshToken, source: "api" };
}
