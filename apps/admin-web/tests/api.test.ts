import { afterEach, describe, expect, it, vi } from "vitest";
import { api, configureApiAuthLifecycle } from "@/lib/api";
import type { TableQuery } from "@/lib/types";

const query: TableQuery = {
  page: 2,
  pageSize: 20,
  search: "",
  sortBy: "name",
  sortDirection: "asc",
  filters: {},
};

function response(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("strict API envelope adapter", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("retains authoritative pagination metadata from the outer API envelope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response({
          success: true,
          data: [{ id: "category-1", name: "Cleaning" }],
          meta: { page: 2, pageSize: 20, total: 45, pageCount: 3 },
        }),
      ),
    );

    await expect(api.getList("/admin/categories", query, "token")).resolves.toEqual({
      rows: [{ id: "category-1", name: "Cleaning" }],
      meta: { page: 2, pageSize: 20, total: 45, totalPages: 3 },
    });
  });

  it("rejects a raw 2xx payload instead of treating it as a successful API contract", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([{ id: "category-1" }])));

    await expect(api.getList("/admin/categories", query, "token")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });

  it("preserves API validation status and error codes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response(
          { success: false, error: { code: "VALIDATION_FAILED", message: "Invalid category" } },
          422,
        ),
      ),
    );

    await expect(api.post("/admin/categories", {}, "token")).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION_FAILED",
      message: "Invalid category",
    });
  });

  it("refreshes concurrent 401 responses once and retries them with the rotated access token", async () => {
    let refreshCalls = 0;
    let authenticationFailures = 0;
    const removeLifecycle = configureApiAuthLifecycle({
      refreshAccessToken: async () => {
        refreshCalls += 1;
        await new Promise((resolve) => window.setTimeout(resolve, 0));
        return "rotated-access";
      },
      onAuthenticationFailure: () => {
        authenticationFailures += 1;
      },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const authorization = new Headers(init?.headers).get("Authorization");
        return authorization === "Bearer rotated-access"
          ? response({ success: true, data: { id: "admin-1" }, meta: {} })
          : response({ success: false, error: { code: "UNAUTHENTICATED", message: "Expired" } }, 401);
      }),
    );

    try {
      await expect(
        Promise.all([
          api.request("/auth/me", { token: "expired-access" }),
          api.request("/admin/dashboard", { token: "expired-access" }),
        ]),
      ).resolves.toEqual([{ id: "admin-1" }, { id: "admin-1" }]);
      expect(refreshCalls).toBe(1);
      expect(authenticationFailures).toBe(0);
    } finally {
      removeLifecycle();
    }
  });
});
