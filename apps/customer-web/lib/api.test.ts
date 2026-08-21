import { beforeEach, describe, expect, it, vi } from "vitest";
import { acceptQuoteRequest, addQuoteInformation, autocompleteLocation, checkServiceability, confirmBookingCompletion, createBookingReview, createCustomerAddress, deleteCustomerAddress, fetchPrivateQuoteMedia, getBookingReview, getBookings, getCustomerAddresses, getQuoteRequest, getQuoteRequests, getServices, rejectQuoteRequest, requestOtp, requestQuoteRevision, resolveLocation, reverseGeocode, updateCustomerAddress } from "@/lib/api";

describe("WhyX live API adapter", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("uses the backend reverse-geocode abstraction, never Google REST directly", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { formattedAddress: "Gokulam, Mysuru 570002", city: "Mysuru", state: "Karnataka", pincode: "570002" }, meta: {} })
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(reverseGeocode(12.31, 76.64)).resolves.toEqual({ label: "Gokulam, Mysuru 570002", city: "Mysuru", state: "Karnataka", pincode: "570002" });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/whyx/locations/reverse-geocode?latitude=12.31&longitude=76.64");
    expect(fetchMock.mock.calls[0]?.[0]).not.toContain("googleapis.com");
  });

  it("returns no location only when reverse geocoding succeeds without a pincode", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { formattedAddress: "Mysuru, Karnataka", city: "Mysuru", state: "Karnataka", pincode: null }, meta: {} }),
    }));

    await expect(reverseGeocode(12.31, 76.64)).resolves.toBeNull();
  });

  it("propagates reverse-geocode provider and network failures for truthful recovery UI", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ success: false, error: { code: "LOCATION_PROVIDER_UNAVAILABLE", message: "Address lookup is temporarily unavailable." } }),
      })
      .mockRejectedValueOnce(new TypeError("network unavailable"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(reverseGeocode(12.31, 76.64)).rejects.toThrow("Address lookup is temporarily unavailable.");
    await expect(reverseGeocode(12.31, 76.64)).rejects.toThrow("network unavailable");
  });

  it("normalizes nested live serviceability location data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: { serviceable: true, city: { name: "Mysuru", state: { name: "Karnataka" } } }, meta: {} }) }));
    await expect(checkServiceability("570001")).resolves.toMatchObject({ data: { serviceable: true, city: "Mysuru", state: "Karnataka" }, source: "api" });
  });

  it("uses the lowest live variant as the displayed appliance price", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: [{
          id: "appliance-1",
          slug: "appliance-diagnosis-visit",
          name: "Appliance Diagnosis Visit",
          pricingType: "FIXED",
          basePricePaise: 69900,
          category: { id: "category-1", name: "Home Appliance Repairs", slug: "appliance-repair" },
          ratingSummary: {
            averageRating: 4.7,
            reviewCount: 18,
            comments: [{ id: "review-1", rating: 5, comment: "Fast diagnosis and clear explanation.", customerName: "Asha M.", createdAt: "2026-08-14T10:00:00.000Z" }],
          },
          variants: [
            { id: "tv", name: "Television", description: "TV diagnosis", pricePaise: 44900, estimatedDurationMinutes: 75 },
            { id: "washer", name: "Washing machine", description: "Washing machine diagnosis", pricePaise: 34900, estimatedDurationMinutes: 75 },
            { id: "fridge", name: "Refrigerator", description: "Refrigerator diagnosis", pricePaise: 39900, estimatedDurationMinutes: 75 },
          ],
          addOns: [],
        }],
        meta: { page: 1, pageSize: 50, total: 1 },
      }),
    }));

    const result = await getServices("570017");

    expect(result.source).toBe("api");
    expect(result.data[0]).toMatchObject({
      slug: "home-appliance-repairs",
      pricePaise: 34900,
      rating: 4.7,
      reviewCount: 18,
      reviews: [{ comment: "Fast diagnosis and clear explanation.", customerName: "Asha M." }],
    });
    expect(result.data[0]?.variants.find((variant) => variant.id === "washer")?.detail).toBe("Washing machine diagnosis");
  });

  it("does not fall back to seed ratings when the API has no service rating summary", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: [{
          id: "plumbing-1",
          slug: "plumbing-repair-visit",
          name: "Plumbing Repair Visit",
          pricingType: "FIXED",
          basePricePaise: 29900,
          category: { id: "category-1", name: "Plumbing", slug: "plumbing" },
          variants: [],
          addOns: [],
        }],
        meta: { page: 1, pageSize: 50, total: 1 },
      }),
    }));

    const result = await getServices("570017");

    expect(result.source).toBe("api");
    expect(result.data[0]).toMatchObject({ slug: "plumbing", rating: 0, reviewCount: 0, reviews: [] });
  });

  it("keeps Google Places credentials server-side for autocomplete and place resolution", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [{ placeId: "place_123456789", label: "Vijayanagar, Mysuru", primaryText: "Vijayanagar", secondaryText: "Mysuru, Karnataka" }], meta: {} }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: { label: "Vijayanagar, Mysuru, Karnataka 570017", city: "Mysuru", state: "Karnataka", pincode: "570017", latitude: 12.3, longitude: 76.6 }, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    await expect(autocompleteLocation("Vijayanagar Mysuru", "1234567890abcdef")).resolves.toHaveLength(1);
    await expect(resolveLocation("place_123456789", "1234567890abcdef")).resolves.toMatchObject({ pincode: "570017", city: "Mysuru" });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/locations/autocomplete?");
    expect(fetchMock.mock.calls[1]?.[0]).toContain("/locations/places/place_123456789?");
    expect(fetchMock.mock.calls.flat().join(" ")).not.toContain("googleapis.com");
  });

  it("sends the backend OTP actor contract and normalizes developmentOtp", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: { requestId: "otp-1", developmentOtp: "482193" }, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);
    await expect(requestOtp("+919876543210")).resolves.toMatchObject({ requestId: "otp-1", devOtp: "482193", purpose: "LOGIN", source: "api" });
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({ mobile: "9876543210", actorType: "CUSTOMER", purpose: "LOGIN" });
  });

  it("loads the authenticated booking review and treats REVIEW_NOT_FOUND as an empty state", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { id: "review-1", serviceRequestId: "booking/1", overallRating: 5, createdAt: "2026-08-13T10:00:00.000Z" }, meta: {} }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ success: false, error: { code: "REVIEW_NOT_FOUND", message: "This booking has not been reviewed yet." } }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getBookingReview("booking/1")).resolves.toMatchObject({ id: "review-1", overallRating: 5 });
    await expect(getBookingReview("booking-2")).resolves.toBeNull();
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/bookings/booking%2F1/review");
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ Authorization: "Bearer customer-token" });
  });

  it("posts only the review ratings and text to the booking subresource", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ success: true, data: { id: "review-1", serviceRequestId: "booking-1", customerId: "customer-1", overallRating: 4, qualityRating: 5, reviewText: "Careful work.", createdAt: "2026-08-13T10:00:00.000Z" }, meta: {} }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(createBookingReview("booking-1", { overallRating: 4, qualityRating: 5, reviewText: "Careful work." })).resolves.toMatchObject({ id: "review-1" });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/bookings/booking-1/review");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ overallRating: 4, qualityRating: 5, reviewText: "Careful work." }),
    });
  });

  it("loads account addresses, bookings, and quotes only from authenticated live endpoints", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    window.localStorage.setItem("whyx-local-bookings-v1", JSON.stringify([{ id: "fake-local-booking" }]));
    window.localStorage.setItem("whyx-seed-quotes-v1", JSON.stringify([{ id: "fake-local-quote" }]));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: [], meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: [], meta: { total: 0 } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: [], meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCustomerAddresses()).resolves.toEqual([]);
    await expect(getBookings()).resolves.toEqual({ data: [], source: "api" });
    await expect(getQuoteRequests()).resolves.toEqual([]);
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringContaining("/customers/me/addresses"),
      expect.stringContaining("/bookings?pageSize=50"),
      expect.stringContaining("/quotes"),
    ]);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.headers).toMatchObject({ Authorization: "Bearer customer-token" });
    }
  });

  it("creates, updates, and soft-deletes addresses through authenticated customer endpoints", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const address = {
      id: "address/one", label: "Home", recipientName: "Live Customer", mobile: "9876543210", houseBuilding: "12A",
      street: "Temple Road", landmark: null, locality: "Vijayanagar", city: "Mysuru", state: "Karnataka", pincode: "570017",
      isDefault: true, createdAt: "2026-08-13T10:00:00.000Z", updatedAt: "2026-08-13T10:00:00.000Z",
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: address, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: { ...address, label: "Parents" }, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: { deleted: true }, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    const input = { label: "Home", recipientName: "Live Customer", mobile: "9876543210", houseBuilding: "12A", street: "Temple Road", locality: "Vijayanagar", city: "Mysuru", state: "Karnataka", pincode: "570017", isDefault: true };
    await expect(createCustomerAddress(input)).resolves.toMatchObject({ id: "address/one", isDefault: true });
    await expect(updateCustomerAddress("address/one", { label: "Parents" })).resolves.toMatchObject({ label: "Parents" });
    await expect(deleteCustomerAddress("address/one")).resolves.toEqual({ deleted: true });

    expect(fetchMock.mock.calls.map(([url, init]) => ({ url: String(url), method: init?.method, body: init?.body, authorization: init?.headers?.Authorization }))).toEqual([
      { url: expect.stringContaining("/customers/me/addresses"), method: "POST", body: JSON.stringify(input), authorization: "Bearer customer-token" },
      { url: expect.stringContaining("/customers/me/addresses/address%2Fone"), method: "PATCH", body: JSON.stringify({ label: "Parents" }), authorization: "Bearer customer-token" },
      { url: expect.stringContaining("/customers/me/addresses/address%2Fone"), method: "DELETE", body: undefined, authorization: "Bearer customer-token" },
    ]);
  });

  it("loads and replies to a quotation through authenticated customer endpoints", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const detail = { id: "quote/one", reference: "WHYX-QR-1", status: "MORE_INFO_REQUIRED", messages: [] };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: detail, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: { ...detail, status: "UNDER_REVIEW" }, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: { ...detail, status: "UNDER_REVIEW" }, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: { ...detail, status: "REJECTED" }, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: { ...detail, status: "REJECTED" }, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getQuoteRequest("quote/one")).resolves.toMatchObject({ reference: "WHYX-QR-1" });
    await expect(addQuoteInformation("quote/one", "The matching chair is available.")).resolves.toMatchObject({ status: "UNDER_REVIEW" });
    await expect(rejectQuoteRequest("quote/one", "The schedule no longer works.")).resolves.toMatchObject({ status: "REJECTED" });

    expect(fetchMock.mock.calls.map(([url, init]) => ({ url: String(url), method: init?.method, body: init?.body }))).toEqual([
      { url: expect.stringContaining("/quotes/quote%2Fone"), method: undefined, body: undefined },
      { url: expect.stringContaining("/quotes/quote%2Fone/information"), method: "POST", body: JSON.stringify({ message: "The matching chair is available." }) },
      { url: expect.stringContaining("/quotes/quote%2Fone"), method: undefined, body: undefined },
      { url: expect.stringContaining("/quotes/quote%2Fone/reject"), method: "POST", body: JSON.stringify({ reason: "The schedule no longer works." }) },
      { url: expect.stringContaining("/quotes/quote%2Fone"), method: undefined, body: undefined },
    ]);
  });

  it("requests an immutable quotation revision with a required customer message", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const revised = { id: "quote/one", reference: "WHYX-QR-1", status: "MORE_INFO_REQUIRED", messages: [] };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: revised, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: revised, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    await expect(requestQuoteRevision("quote/one", "Please remove polishing from the scope.")).resolves.toMatchObject({ status: "MORE_INFO_REQUIRED" });

    expect(fetchMock.mock.calls.map(([url, init]) => ({ url: String(url), method: init?.method, body: init?.body }))).toEqual([
      { url: expect.stringContaining("/quotes/quote%2Fone/revision-request"), method: "POST", body: JSON.stringify({ message: "Please remove polishing from the scope." }) },
      { url: expect.stringContaining("/quotes/quote%2Fone"), method: undefined, body: undefined },
    ]);
  });

  it("loads opaque private quote media with bearer authorization and no token in the URL", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const bytes = new Blob(["private-image"], { type: "image/webp" });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => bytes,
    });
    vi.stubGlobal("fetch", fetchMock);
    const asset = {
      id: "asset-1",
      mediaType: "IMAGE",
      mimeType: "image/webp",
      extension: "webp",
      sizeBytes: bytes.size,
      createdAt: "2026-08-13T10:00:00.000Z",
      contentUrl: "/media/assets/asset-1/content",
    };

    await expect(fetchPrivateQuoteMedia(asset)).resolves.toBe(bytes);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/media/assets/asset-1/content"),
      expect.objectContaining({ headers: { Accept: "image/webp", Authorization: "Bearer customer-token" } }),
    );
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain("customer-token");
  });

  it("accepts a quoted revision with an idempotency key and explicitly captures only in development", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const accepted = {
      id: "booking-quote-1",
      reference: "WHYX-SR-1",
      status: "PAYMENT_PENDING",
      scheduledStart: "2026-08-20T04:30:00.000Z",
      scheduledEnd: "2026-08-20T06:30:00.000Z",
      grandTotalPaise: 180800,
      items: [{ serviceName: "Chair repair labour and finishing" }],
      payments: [{ id: "payment/one", status: "INITIATED", method: "ONLINE_GATEWAY" }],
      statusHistory: [],
    };
    const captured = { ...accepted, status: "AWAITING_ASSIGNMENT", payments: [{ id: "payment/one", status: "CAPTURED", method: "ONLINE_GATEWAY" }] };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: accepted, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: { status: "CAPTURED" }, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: captured, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    await expect(acceptQuoteRequest("quote-1", { scheduledStart: accepted.scheduledStart, idempotencyKey: "quote-accept-1234", captureDevelopmentPayment: true })).resolves.toMatchObject({ id: accepted.id, status: "CONFIRMED", totalPaise: 180800 });
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ "Idempotency-Key": "quote-accept-1234", Authorization: "Bearer customer-token" });
    expect(fetchMock.mock.calls[1]?.[0]).toContain("/payments/payment%2Fone/development/capture");
    expect(fetchMock.mock.calls[1]?.[1]?.headers).toMatchObject({ "Idempotency-Key": "quote-accept-1234-capture" });
  });

  it("confirms customer completion and reloads the authoritative booking", async () => {
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
    const completed = { id: "booking/one", reference: "WHYX-SR-1", status: "COMPLETED", scheduledStart: "2026-08-20T04:30:00.000Z", scheduledEnd: "2026-08-20T05:30:00.000Z", grandTotalPaise: 35282, items: [], payments: [], statusHistory: [] };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ success: true, data: { id: completed.id, status: "COMPLETED" }, meta: {} }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ success: true, data: completed, meta: {} }) });
    vi.stubGlobal("fetch", fetchMock);

    await expect(confirmBookingCompletion("booking/one")).resolves.toMatchObject({ id: "booking/one", status: "COMPLETED" });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/bookings/booking%2Fone/status");
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ status: "COMPLETED" }));
  });
});
