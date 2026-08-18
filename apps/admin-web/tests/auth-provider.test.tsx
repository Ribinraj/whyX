import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "@/components/auth/auth-provider";

const storageKey = "whyx.admin.session.v1";

function envelope(data: unknown, status = 200) {
  return new Response(
    JSON.stringify(status >= 400 ? data : { success: true, data, meta: {} }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

function Probe() {
  const { ready, session, signOut } = useAuth();
  if (!ready) return <span>Validating</span>;
  if (!session) return <span>Signed out</span>;
  return <button onClick={() => void signOut()}>{session.user.name}</button>;
}

describe("live admin session lifecycle", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("refreshes an expired stored session, validates /auth/me, and revokes on logout", async () => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        accessToken: "expired-access",
        refreshToken: "old-refresh",
        source: "api",
        user: {
          id: "admin-1",
          name: "Untrusted Stored Name",
          mobile: "9845182014",
          role: "ADMIN",
          permissions: ["*"],
        },
      }),
    );
    const requests: Array<{ url: string; authorization: string | null; body: string | null }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const authorization = new Headers(init?.headers).get("Authorization");
        requests.push({ url, authorization, body: typeof init?.body === "string" ? init.body : null });
        if (url.endsWith("/auth/me") && authorization === "Bearer expired-access") {
          return envelope({ success: false, error: { code: "UNAUTHENTICATED", message: "Expired" } }, 401);
        }
        if (url.endsWith("/auth/refresh")) {
          return envelope({ accessToken: "rotated-access", refreshToken: "rotated-refresh", expiresInSeconds: 900 });
        }
        if (url.endsWith("/auth/me") && authorization === "Bearer rotated-access") {
          return envelope({
            actorType: "SYSTEM_USER",
            status: "ACTIVE",
            id: "admin-1",
            name: "Live Admin",
            mobile: "9845182014",
            roles: ["ADMIN"],
          });
        }
        if (url.endsWith("/auth/logout")) return envelope({ loggedOut: true });
        throw new Error(`Unexpected request ${url}`);
      }),
    );

    render(<StrictMode><AuthProvider><Probe /></AuthProvider></StrictMode>);
    const accountButton = await screen.findByRole("button", { name: "Live Admin" });
    expect(requests.filter(({ url }) => url.endsWith("/auth/refresh"))).toHaveLength(1);
    expect(JSON.parse(window.localStorage.getItem(storageKey) ?? "{}")).toMatchObject({
      accessToken: "rotated-access",
      refreshToken: "rotated-refresh",
      user: { name: "Live Admin", permissions: [] },
    });

    fireEvent.click(accountButton);
    await screen.findByText("Signed out");
    await waitFor(() => expect(requests.some(({ url }) => url.endsWith("/auth/logout"))).toBe(true));
    const logoutRequest = requests.find(({ url }) => url.endsWith("/auth/logout"));
    expect(logoutRequest?.body).toBe(JSON.stringify({ refreshToken: "rotated-refresh" }));
    expect(window.localStorage.getItem(storageKey)).toBeNull();
  });

  it("rejects a legacy browser seed session without contacting protected resources", async () => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        accessToken: "development-seed-session",
        source: "seed",
        user: { id: "seed", name: "Seed Admin", mobile: "7756873424", role: "SUPER_ADMIN", permissions: ["*"] },
      }),
    );
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<AuthProvider><Probe /></AuthProvider>);
    await screen.findByText("Signed out");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(storageKey)).toBeNull();
  });
});
