import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/components/auth/auth-provider";

function AuthProbe() {
  const { profile, hydrated, sessionStatus } = useAuth();
  return <div><span>{hydrated ? "ready" : "checking"}</span><span>{sessionStatus}</span>{profile ? <strong>{profile.name}</strong> : null}</div>;
}

describe("AuthProvider live hydration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("never promotes a stale cached profile when access and refresh are rejected", async () => {
    window.localStorage.setItem("whyx-customer-profile-v1", JSON.stringify({ id: "stale", name: "Stale Customer", mobile: "9000000000" }));
    window.localStorage.setItem("whyx-access-token-v1", "expired-access");
    window.localStorage.setItem("whyx-refresh-token-v1", "expired-refresh");
    window.localStorage.setItem("whyx-local-bookings-v1", JSON.stringify([{ serviceName: "Fake local booking" }]));
    window.localStorage.setItem("whyx-seed-quotes-v1", JSON.stringify([{ reference: "FAKE-QUOTE" }]));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } }) })
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ success: false, error: { code: "REFRESH_TOKEN_INVALID", message: "Expired" } }) });
    vi.stubGlobal("fetch", fetchMock);

    render(<AuthProvider><AuthProbe /></AuthProvider>);
    expect(screen.queryByText("Stale Customer")).not.toBeInTheDocument();
    await screen.findByText("expired");
    expect(screen.queryByText("Stale Customer")).not.toBeInTheDocument();
    expect(window.localStorage.getItem("whyx-customer-profile-v1")).toBeNull();
    expect(window.localStorage.getItem("whyx-access-token-v1")).toBeNull();
    expect(window.localStorage.getItem("whyx-refresh-token-v1")).toBeNull();
    expect(window.localStorage.getItem("whyx-local-bookings-v1")).toBeNull();
    expect(window.localStorage.getItem("whyx-seed-quotes-v1")).toBeNull();
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringContaining("/auth/me"),
      expect.stringContaining("/auth/refresh"),
    ]);
  });

  it("refreshes an expired access token before exposing the live customer profile", async () => {
    window.localStorage.setItem("whyx-customer-profile-v1", JSON.stringify({ id: "stale", name: "Cached Name", mobile: "9000000000" }));
    window.localStorage.setItem("whyx-access-token-v1", "expired-access");
    window.localStorage.setItem("whyx-refresh-token-v1", "valid-refresh");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ success: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } }) })
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: { accessToken: "rotated-access", refreshToken: "rotated-refresh" }, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: { actorType: "CUSTOMER", id: "customer-1", name: "Live Customer", mobile: "9876543210", email: "live@example.com", mobileVerified: true }, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    render(<AuthProvider><AuthProbe /></AuthProvider>);
    expect(screen.queryByText("Cached Name")).not.toBeInTheDocument();
    await screen.findByText("Live Customer");
    await waitFor(() => expect(screen.getByText("authenticated")).toBeInTheDocument());
    expect(window.localStorage.getItem("whyx-access-token-v1")).toBe("rotated-access");
    expect(window.localStorage.getItem("whyx-refresh-token-v1")).toBe("rotated-refresh");
    expect(window.localStorage.getItem("whyx-customer-profile-v1")).toBeNull();
  });
});
