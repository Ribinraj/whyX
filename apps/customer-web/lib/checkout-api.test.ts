import { beforeEach, describe, expect, it, vi } from "vitest";
import { captureDevelopmentPayment, createCheckoutIntent, type CheckoutPayload } from "@/lib/api";

const payload: CheckoutPayload = {
  address: { label: "Home", recipientName: "Demo Customer", mobile: "9876543210", house: "12A", street: "Temple Road", city: "Mysuru", state: "Karnataka", pincode: "570017" },
  scheduledDate: "2026-08-20",
  timeSlot: "10:00 – 12:00",
  paymentMethod: "DEVELOPMENT_PROVIDER",
  items: [{ serviceId: "service-1", serviceSlug: "plumbing", variantId: "variant-1", quantity: 1, addonIds: [] }],
  idempotencyKey: "web-checkout-one-stable-key",
};

const address = {
  id: "address-1", label: "Home", recipientName: "Demo Customer", mobile: "9876543210", houseBuilding: "12A",
  street: "Temple Road", landmark: null, locality: "Temple Road", city: "Mysuru", state: "Karnataka", pincode: "570017",
  isDefault: true, createdAt: "2026-08-14T09:00:00.000Z", updatedAt: "2026-08-14T09:00:00.000Z",
};

const checkout = {
  id: "booking-1", reference: "WHYX-SR-1", status: "PAYMENT_PENDING",
  scheduledStart: "2026-08-20T04:30:00.000Z", scheduledEnd: "2026-08-20T06:30:00.000Z", grandTotalPaise: 35282,
  payments: [{ id: "payment/1", reference: "WHYX-PAY-1", status: "INITIATED", method: "ONLINE_GATEWAY", provider: "development", amountPaise: 35282, currency: "INR" }],
};

function ok(data: unknown, status = 200) {
  return { ok: true, status, json: async () => ({ success: true, data, meta: {} }) };
}

describe("fixed checkout payment transport", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    window.localStorage.setItem("whyx-access-token-v1", "customer-token");
  });

  it("stages checkout and confirms a demo receipt only from a CAPTURED API response", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(ok({ token: "cart-token" }))
      .mockResolvedValueOnce(ok([address]))
      .mockResolvedValueOnce(ok(checkout, 201))
      .mockResolvedValueOnce(ok({ ...checkout.payments[0], status: "CAPTURED", providerTransactionId: "dev_1234567890abcdef12345678", updatedAt: "2026-08-14T09:05:00.000Z" }, 201));
    vi.stubGlobal("fetch", fetchMock);

    const intent = await createCheckoutIntent(payload);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls.some(([, init]) => String(init?.body).match(/4242|demo\.customer@upi|cardCvv/))).toBe(false);
    await expect(captureDevelopmentPayment(intent, payload.idempotencyKey)).resolves.toMatchObject({ status: "CAPTURED", amountPaise: 35282, paymentReference: "WHYX-PAY-1" });
    expect(fetchMock.mock.calls[2]?.[1]?.headers).toMatchObject({ "Idempotency-Key": payload.idempotencyKey });
    expect(fetchMock.mock.calls[3]?.[1]?.headers).toMatchObject({ "Idempotency-Key": payload.idempotencyKey });
  });

  it("does not issue a receipt when capture is unconfirmed and fails closed outside development", async () => {
    const intent = { bookingId: "booking-1", bookingReference: "WHYX-SR-1", totalPaise: 35282, paymentId: "payment-1", paymentReference: "WHYX-PAY-1", paymentStatus: "INITIATED" };
    const fetchMock = vi.fn().mockResolvedValue(ok({ id: "payment-1", reference: "WHYX-PAY-1", status: "INITIATED", provider: "development", amountPaise: 35282, currency: "INR", providerTransactionId: "dev_pending", updatedAt: "2026-08-14T09:05:00.000Z" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(captureDevelopmentPayment(intent, "same-idempotency-key")).rejects.toThrow("did not confirm CAPTURED");

    vi.stubEnv("NODE_ENV", "production");
    fetchMock.mockClear();
    await expect(captureDevelopmentPayment(intent, "same-idempotency-key")).rejects.toThrow("unavailable outside the development environment");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reuses an exact active address across checkout retries instead of creating duplicates", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(ok({ token: "cart-token" }))
      .mockResolvedValueOnce(ok([]))
      .mockResolvedValueOnce(ok(address, 201))
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ success: false, error: { code: "CHECKOUT_UNAVAILABLE", message: "Checkout unavailable." } }) })
      .mockResolvedValueOnce(ok({ token: "cart-token" }))
      .mockResolvedValueOnce(ok([address]))
      .mockResolvedValueOnce(ok(checkout, 201));
    vi.stubGlobal("fetch", fetchMock);

    await expect(createCheckoutIntent(payload)).rejects.toThrow("Checkout unavailable");
    await expect(createCheckoutIntent(payload)).resolves.toMatchObject({ bookingId: "booking-1", paymentId: "payment/1" });
    expect(fetchMock.mock.calls.filter(([url, init]) => String(url).includes("/customers/me/addresses") && init?.method === "POST")).toHaveLength(1);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/checkout")).map(([, init]) => init?.headers)).toEqual([
      expect.objectContaining({ "Idempotency-Key": payload.idempotencyKey }),
      expect.objectContaining({ "Idempotency-Key": payload.idempotencyKey }),
    ]);
  });
});
