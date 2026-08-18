import { afterEach, describe, expect, it, vi } from "vitest";
import {
  endOfIstDay,
  fetchPrivateQuoteMedia,
  percentToBasisPoints,
  rupeesToPaise,
  type QuoteMediaAsset,
} from "@/lib/quote-api";

describe("quote transport helpers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("converts operator decimal inputs to exact integer paise and basis points", () => {
    expect(rupeesToPaise("1200.05")).toBe(120_005);
    expect(rupeesToPaise("0.9")).toBe(90);
    expect(rupeesToPaise("12.345")).toBeNull();
    expect(percentToBasisPoints("18")).toBe(1800);
    expect(percentToBasisPoints("18.25")).toBe(1825);
    expect(percentToBasisPoints("100.01")).toBeNull();
    expect(endOfIstDay("2026-08-30")).toBe("2026-08-30T18:29:59.999Z");
  });

  it("fetches private content with bearer auth but keeps the token out of the URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("evidence", {
      status: 200,
      headers: { "Content-Type": "image/png" },
    }));
    vi.stubGlobal("fetch", fetchMock);
    const asset: QuoteMediaAsset = {
      id: "asset-1",
      mediaType: "IMAGE",
      mimeType: "image/png",
      extension: "png",
      sizeBytes: 8,
      createdAt: "2026-08-13T10:00:00.000Z",
      contentUrl: "/media/assets/asset-1/content",
    };

    const content = await fetchPrivateQuoteMedia(asset, "private-admin-token");
    expect(content.type).toBe("image/png");
    expect(content.size).toBe(8);
    expect(await content.text()).toBe("evidence");

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/media\/assets\/asset-1\/content$/);
    expect(url).not.toContain("private-admin-token");
    expect(new Headers(options.headers).get("Authorization")).toBe("Bearer private-admin-token");
  });

  it("rejects server-supplied storage paths before fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      fetchPrivateQuoteMedia({
        id: "asset-1",
        mediaType: "IMAGE",
        mimeType: "image/png",
        extension: "png",
        sizeBytes: 8,
        createdAt: "2026-08-13T10:00:00.000Z",
        contentUrl: "/media/assets/quote/2026/photo.png/content",
      }, "token"),
    ).rejects.toMatchObject({ code: "INVALID_MEDIA_REFERENCE" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
