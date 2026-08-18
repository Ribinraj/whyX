import { afterEach, describe, expect, it, vi } from "vitest";
import {
  catalogueWorkforceApi,
  parseGalleryLines,
  paiseToRupees,
  rupeesToPaise,
  serializeGallery,
} from "@/lib/catalogue-workforce-api";

function success(data: unknown) {
  return new Response(JSON.stringify({ success: true, data, meta: {} }), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("catalogue and workforce detail transport", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("targets the nested catalogue API and keeps the token out of URLs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(success({ id: "variant-1" }));
    vi.stubGlobal("fetch", fetchMock);
    await catalogueWorkforceApi.createVariant("service-1", { name: "2 BHK", code: "TWO_BHK", pricePaise: 449900 }, "admin-token");
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/admin\/catalogue-workforce\/services\/service-1\/variants$/);
    expect(url).not.toContain("admin-token");
    expect(new Headers(options.headers).get("Authorization")).toBe("Bearer admin-token");
    expect(JSON.parse(String(options.body))).toMatchObject({ pricePaise: 449900 });
  });

  it("saves pincode mappings as an atomic collection payload", async () => {
    const fetchMock = vi.fn().mockResolvedValue(success({ pincode: { id: "pin-1" }, options: {} }));
    vi.stubGlobal("fetch", fetchMock);
    await catalogueWorkforceApi.updatePincodeMappings("pin-1", { categoryIds: ["category-1"], serviceIds: ["service-1"] }, "admin-token");
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/admin\/catalogue-workforce\/pincodes\/pin-1\/mappings$/);
    expect(options.method).toBe("PUT");
    expect(JSON.parse(String(options.body))).toEqual({ categoryIds: ["category-1"], serviceIds: ["service-1"] });
  });

  it("converts UI rupees to integer paise and round-trips gallery metadata", () => {
    expect(rupeesToPaise("699.50")).toBe(69950);
    expect(paiseToRupees(69950)).toBe("699.5");
    const gallery = parseGalleryLines("/assets/services/ac.webp | AC service | Indoor unit\nhttps://cdn.example.test/tool.webp | Tools");
    expect(gallery).toEqual([
      { url: "/assets/services/ac.webp", altText: "AC service", caption: "Indoor unit" },
      { url: "https://cdn.example.test/tool.webp", altText: "Tools" },
    ]);
    expect(serializeGallery(gallery)).toContain("/assets/services/ac.webp | AC service | Indoor unit");
    expect(() => parseGalleryLines("javascript:alert(1)")).toThrow(/Gallery row 1/);
  });
});
