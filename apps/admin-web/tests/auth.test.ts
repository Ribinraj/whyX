import { describe, expect, it } from "vitest";
import {
  applyRefreshTokens,
  hasPermission,
  isValidIndianMobile,
  normalizeAdminProfile,
  normalizeAuthSession,
  normalizeMobile,
  normalizeStoredAuthSession,
} from "@/lib/auth";

describe("admin authentication helpers", () => {
  it("normalizes Indian mobile input", () => {
    expect(normalizeMobile("+91 77568-73424")).toBe("7756873424");
    expect(isValidIndianMobile("7756873424")).toBe(true);
    expect(isValidIndianMobile("1234567890")).toBe(false);
  });

  it("normalizes API auth responses", () => {
    expect(
      normalizeAuthSession({
        tokens: { accessToken: "access-token", refreshToken: "refresh-token" },
        principal: {
          subject: "usr-1",
          actorType: "SYSTEM_USER",
          mobile: "9845182014",
          roles: ["MANAGER"],
        },
      }),
    ).toEqual({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      source: "api",
      user: {
        id: "usr-1",
        name: "WhyX Admin",
        mobile: "9845182014",
        role: "MANAGER",
        permissions: [],
      },
    });
  });

  it("selects the highest administrative role deterministically for multi-role users", () => {
    expect(
      normalizeAuthSession({
        tokens: { accessToken: "access-token", refreshToken: "refresh-token" },
        principal: {
          subject: "usr-1",
          actorType: "SYSTEM_USER",
          mobile: "9845182014",
          roles: ["ACCOUNTS", "ADMIN", "SUPER_ADMIN"],
        },
      })?.user.role,
    ).toBe("SUPER_ADMIN");
  });

  it("rejects customer and incomplete token responses", () => {
    expect(
      normalizeAuthSession({
        tokens: { accessToken: "access", refreshToken: "refresh" },
        principal: { subject: "customer-1", actorType: "CUSTOMER", mobile: "9845182014", roles: [] },
      }),
    ).toBeNull();
    expect(
      normalizeAuthSession({
        tokens: { accessToken: "access" },
        principal: { subject: "admin-1", actorType: "SYSTEM_USER", mobile: "9845182014", roles: ["ADMIN"] },
      }),
    ).toBeNull();
  });

  it("does not trust browser-stored permissions and requires a live active system profile", () => {
    expect(
      normalizeStoredAuthSession({
        accessToken: "access",
        refreshToken: "refresh",
        source: "api",
        user: {
          id: "admin-1",
          name: "Stored Admin",
          mobile: "9845182014",
          role: "ADMIN",
          permissions: ["*"],
        },
      })?.user.permissions,
    ).toEqual([]);
    expect(
      normalizeAdminProfile({
        actorType: "SYSTEM_USER",
        status: "ACTIVE",
        id: "admin-1",
        name: "Live Admin",
        mobile: "9845182014",
        roles: ["ADMIN"],
      }),
    ).toMatchObject({ name: "Live Admin", role: "ADMIN", permissions: [] });
    expect(
      normalizeAdminProfile({
        actorType: "SYSTEM_USER",
        status: "ACTIVE",
        id: "admin-1",
        name: "Permission Admin",
        mobile: "9845182014",
        roles: ["ADMIN"],
        permissions: [{ key: "catalogue.write" }, "bookings.read"],
      })?.permissions,
    ).toEqual(["catalogue.write", "bookings.read"]);
    expect(
      normalizeAdminProfile({
        actorType: "SYSTEM_USER",
        status: "SUSPENDED",
        id: "admin-1",
        mobile: "9845182014",
        roles: ["ADMIN"],
      }),
    ).toBeNull();
  });

  it("rotates both tokens and enforces permission-aware access", () => {
    const session = {
      accessToken: "old-access",
      refreshToken: "old-refresh",
      source: "api" as const,
      user: {
        id: "usr-2",
        name: "Accounts User",
        mobile: "9876543210",
        role: "ACCOUNTS",
        permissions: ["payments.read"],
      },
    };
    expect(applyRefreshTokens(session, { accessToken: "new-access", refreshToken: "new-refresh" })).toMatchObject({
      accessToken: "new-access",
      refreshToken: "new-refresh",
    });
    expect(
      hasPermission(session, "payments.refund"),
    ).toBe(false);
  });
});
