import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assignBookingEmployee,
  fetchPrivateOperationsMedia,
  getAssignableEmployees,
  type OperationsMediaAsset,
} from "@/lib/operations-detail-api";

describe("operations detail transport", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("fetches opaque private media with bearer auth and no token in the URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("proof", {
      status: 200,
      headers: { "Content-Type": "image/jpeg" },
    }));
    vi.stubGlobal("fetch", fetchMock);
    const asset: OperationsMediaAsset = {
      id: "asset-opaque-1",
      mediaType: "IMAGE",
      mimeType: "image/jpeg",
      extension: "jpg",
      sizeBytes: 5,
      createdAt: "2026-08-13T10:00:00.000Z",
      contentUrl: "/media/assets/asset-opaque-1/content",
    };

    const content = await fetchPrivateOperationsMedia(asset, "private-admin-token");
    expect(content.type).toBe("image/jpeg");
    expect(await content.text()).toBe("proof");
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/media\/assets\/asset-opaque-1\/content$/);
    expect(url).not.toContain("private-admin-token");
    expect(new Headers(options.headers).get("Authorization")).toBe("Bearer private-admin-token");
  });

  it("rejects storage paths before any private-media fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchPrivateOperationsMedia({
      id: "asset-1",
      mediaType: "IMAGE",
      mimeType: "image/jpeg",
      extension: "jpg",
      sizeBytes: 5,
      createdAt: "2026-08-13T10:00:00.000Z",
      contentUrl: "/media/assets/service-before/2026/photo.jpg/content",
    }, "token")).rejects.toMatchObject({ code: "INVALID_MEDIA_REFERENCE" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("discovers available professionals by booking pincode and catalogue service", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: true,
      data: [{ id: "employee-1", employeeCode: "WHYX-E-001", employmentType: "IN_HOUSE", available: true, systemUser: { id: "user-1", name: "Ravi", mobile: "9000000003" } }],
      meta: { page: 1, pageSize: 100, total: 1 },
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAssignableEmployees({
      pincode: { id: "pin-1", code: "570012", locality: "Kuvempunagar" },
      items: [{ catalogueServiceId: "service/one" }],
    } as never, "admin-token")).resolves.toEqual([expect.objectContaining({ id: "employee-1" })]);

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/admin/employees?");
    expect(url).toContain("pincode=570012");
    expect(url).toContain("serviceId=service%2Fone");
    expect(new Headers(options.headers).get("Authorization")).toBe("Bearer admin-token");
  });

  it("requires a professional to be eligible for every service in a multi-service booking", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: true,
      data: [],
      meta: { page: 1, pageSize: 100, total: 0 },
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    await getAssignableEmployees({
      pincode: { id: "pin-1", code: "570012", locality: "Kuvempunagar" },
      items: [
        { catalogueServiceId: "service/one" },
        { catalogueServiceId: "service/two" },
        { catalogueServiceId: "service/one" },
      ],
    } as never, "admin-token");

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsed = new URL(url);
    expect(parsed.searchParams.get("serviceId")).toBeNull();
    expect(parsed.searchParams.getAll("serviceIds")).toEqual(["service/one", "service/two"]);
  });

  it("posts assignment decisions without client-side lifecycle overrides", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: true,
      data: { id: "assignment-1", status: "ACTIVE" },
      meta: {},
    }), { status: 201, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    await assignBookingEmployee("booking/one", { employeeId: "employee-1", reason: "Mysuru dispatch" }, "admin-token");
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/admin/bookings/booking%2Fone/assignments");
    expect(options.method).toBe("POST");
    expect(options.body).toBe(JSON.stringify({ employeeId: "employee-1", reason: "Mysuru dispatch" }));
  });
});
