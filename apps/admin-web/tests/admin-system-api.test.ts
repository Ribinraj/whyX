import { afterEach, describe, expect, it, vi } from "vitest";
import {
  adminSystemApi,
  fetchAuthorizedMediaAsset,
  type AdminMediaAsset,
} from "@/lib/admin-system-api";

function jsonResponse(data: unknown, meta: unknown = {}) {
  return new Response(JSON.stringify({ success: true, data, meta }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

const role = {
  id: "role-1",
  name: "ADMIN",
  description: "Platform administration",
  active: true,
  userCount: 2,
  activeUserCount: 1,
  permissionCount: 4,
  createdAt: "2026-08-13T06:00:00.000Z",
  updatedAt: "2026-08-13T06:00:00.000Z",
};

describe("admin system API contracts", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("normalizes a live role list and preserves pagination metadata", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([role], {
      page: 1,
      pageSize: 100,
      total: 1,
      pageCount: 1,
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(adminSystemApi.roles("admin-token")).resolves.toMatchObject({
      rows: [{ id: "role-1", activeUserCount: 1, permissionCount: 4 }],
      meta: { page: 1, pageSize: 100, total: 1, totalPages: 1 },
    });
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/admin/system/roles?");
    expect(new Headers(options.headers).get("Authorization")).toBe("Bearer admin-token");
  });

  it("rejects inconsistent live role counters instead of inventing a fallback", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse([
      { ...role, userCount: 1, activeUserCount: 2 },
    ], { total: 1 })));

    await expect(adminSystemApi.roles("admin-token")).rejects.toMatchObject({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });

  it("opens claimed private media with bearer auth and never places the token in the URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("private-bytes", {
      status: 200,
      headers: { "Content-Type": "image/png" },
    }));
    vi.stubGlobal("fetch", fetchMock);
    const asset: AdminMediaAsset = {
      id: "asset-1",
      purpose: "QUOTE",
      mediaType: "IMAGE",
      mimeType: "image/png",
      extension: "png",
      sizeBytes: 13,
      uploaderType: "CUSTOMER",
      uploaderId: "customer-1",
      claimedByType: "QUOTE_REQUEST",
      claimedById: "quote-1",
      claimedAt: "2026-08-13T06:00:00.000Z",
      claimState: "CLAIMED",
      contentPath: "/media/assets/asset-1/content",
      createdAt: "2026-08-13T06:00:00.000Z",
      updatedAt: "2026-08-13T06:00:00.000Z",
    };

    const content = await fetchAuthorizedMediaAsset(asset, "private-token");
    expect(await content.text()).toBe("private-bytes");
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/media\/assets\/asset-1\/content$/);
    expect(url).not.toContain("private-token");
    expect(new Headers(options.headers).get("Authorization")).toBe("Bearer private-token");
  });

  it("refuses unclaimed media before making a content request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      fetchAuthorizedMediaAsset({
        id: "asset-2",
        purpose: "QUOTE",
        mediaType: "IMAGE",
        mimeType: "image/png",
        extension: "png",
        sizeBytes: 10,
        uploaderType: "CUSTOMER",
        uploaderId: "customer-1",
        claimedByType: null,
        claimedById: null,
        claimedAt: null,
        claimState: "UNCLAIMED",
        contentPath: null,
        createdAt: "2026-08-13T06:00:00.000Z",
        updatedAt: "2026-08-13T06:00:00.000Z",
      }, "private-token"),
    ).rejects.toMatchObject({ code: "MEDIA_NOT_CLAIMED" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses the root-owned notification-template write contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      id: "template-1",
      event: "BOOKING_CREATED",
      channel: "IN_APP",
      title: "Booking {{booking_reference}}",
      body: "Created",
      active: true,
      createdAt: "2026-08-13T06:00:00.000Z",
      updatedAt: "2026-08-13T06:00:00.000Z",
    }));
    vi.stubGlobal("fetch", fetchMock);

    await adminSystemApi.createNotificationTemplate({
      event: "BOOKING_CREATED",
      channel: "IN_APP",
      title: "Booking {{booking_reference}}",
      body: "Created",
      active: true,
    }, "admin-token");

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/admin\/notification-templates$/);
    expect(options.method).toBe("POST");
    expect(JSON.parse(String(options.body))).toEqual({
      event: "BOOKING_CREATED",
      channel: "IN_APP",
      title: "Booking {{booking_reference}}",
      body: "Created",
      active: true,
    });
  });
});
