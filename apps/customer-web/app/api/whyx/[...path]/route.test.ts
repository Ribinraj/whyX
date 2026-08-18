import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH } from "./route";

const context = (path: string[]) => ({ params: Promise.resolve({ path }) });

describe("WhyX same-origin API proxy", () => {
  afterEach(() => {
    delete process.env.WHYX_API_INTERNAL_URL;
    vi.restoreAllMocks();
  });

  it("forwards a public location query to the configured internal API without browser origin headers", async () => {
    process.env.WHYX_API_INTERNAL_URL = "http://127.0.0.1:4199/api/v1";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(
      JSON.stringify({ success: true, data: [{ placeId: "place-1" }], meta: {} }),
      { status: 200, headers: { "Content-Type": "application/json", "X-Request-Id": "request-1" } },
    ));

    const response = await GET(
      new Request("http://192.168.1.20:3000/api/whyx/locations/autocomplete?input=Kuvempu%20Nagar", {
        headers: { Accept: "application/json", Origin: "http://192.168.1.20:3000" },
      }),
      context(["locations", "autocomplete"]),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("http://127.0.0.1:4199/api/v1/locations/autocomplete?input=Kuvempu%20Nagar");
    const forwarded = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
    expect(forwarded.get("accept")).toBe("application/json");
    expect(forwarded.has("origin")).toBe(false);
    expect(response.headers.get("x-request-id")).toBe("request-1");
  });

  it("preserves authenticated mutation headers, encoded resource ids, and JSON bodies", async () => {
    process.env.WHYX_API_INTERNAL_URL = "http://127.0.0.1:4199/api/v1/";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(
      JSON.stringify({ success: true, data: { id: "address/one" }, meta: {} }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    ));
    const body = JSON.stringify({ isDefault: true });

    const response = await PATCH(
      new Request("http://localhost:3000/api/whyx/customers/me/addresses/address%2Fone", {
        method: "PATCH",
        headers: {
          Authorization: "Bearer customer-token",
          "Content-Type": "application/json",
          "Idempotency-Key": "request-key",
        },
        body,
      }),
      context(["customers", "me", "addresses", "address/one"]),
    );

    expect(response.status).toBe(200);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("http://127.0.0.1:4199/api/v1/customers/me/addresses/address%2Fone");
    const init = fetchMock.mock.calls[0]?.[1];
    const forwarded = init?.headers as Headers;
    expect(forwarded.get("authorization")).toBe("Bearer customer-token");
    expect(forwarded.get("idempotency-key")).toBe("request-key");
    await expect(new Response(init?.body as BodyInit).text()).resolves.toBe(body);
  });

  it("returns the standard safe envelope when the internal API cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("connect ECONNREFUSED internal-host"));

    const response = await GET(
      new Request("http://localhost:3000/api/whyx/health"),
      context(["health"]),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      success: false,
      error: {
        code: "API_UNAVAILABLE",
        message: "WhyX services are temporarily unavailable. Please try again.",
        details: null,
      },
    });
  });

  it("rejects path traversal before contacting the internal API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await GET(
      new Request("http://localhost:3000/api/whyx/../admin/settings"),
      context(["..", "admin", "settings"]),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: { code: "INVALID_API_PATH" },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
