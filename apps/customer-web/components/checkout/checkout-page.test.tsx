import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkoutFingerprint, type CheckoutSnapshot } from "@/lib/checkout-attempt";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  clearCart: vi.fn(),
  checkServiceability: vi.fn(),
  createCheckoutIntent: vi.fn(),
  captureDevelopmentPayment: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace, push: mocks.push }) }));
vi.mock("@/components/auth/auth-provider", () => ({ useAuth: () => ({ profile: { id: "customer-1", name: "Demo Customer", mobile: "9876543210", mobileVerified: true } }) }));
vi.mock("@/components/cart/cart-provider", () => ({
  useCart: () => ({
    hydrated: true,
    clearCart: mocks.clearCart,
    subtotalPaise: 29900,
    items: [{ id: "line-1", serviceId: "service-1", serviceSlug: "plumbing", serviceName: "Plumbing visit", image: "/plumbing.webp", variantId: "variant-1", variantName: "Tap repair", quantity: 1, unitPricePaise: 29900, addons: [] }],
  }),
}));
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, checkServiceability: mocks.checkServiceability, createCheckoutIntent: mocks.createCheckoutIntent, captureDevelopmentPayment: mocks.captureDevelopmentPayment };
});

import { CheckoutPage } from "@/components/checkout/checkout-page";

const intent = { bookingId: "booking-1", bookingReference: "WHYX-SR-1", totalPaise: 35282, paymentId: "payment-1", paymentReference: "WHYX-PAY-1", paymentStatus: "INITIATED" };
const receipt = { paymentId: "payment-1", paymentReference: "WHYX-PAY-1", providerTransactionId: "dev_1234567890abcdef12345678", amountPaise: 35282, currency: "INR" as const, status: "CAPTURED" as const, confirmedAt: "2026-08-14T09:05:00.000Z" };

async function reachCardReview(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/recipient name/i), "Demo Customer");
  await user.type(screen.getByLabelText(/mobile number/i), "9876543210");
  await user.type(screen.getByLabelText(/house \/ building/i), "12A");
  await user.type(screen.getByLabelText(/street \/ locality/i), "Temple Road");
  await user.click(screen.getByRole("button", { name: /check address/i }));
  await user.click(await screen.findByRole("radio", { name: /08:00 – 10:00/i }));
  await user.click(screen.getByRole("button", { name: /^continue/i }));
  await user.click(await screen.findByRole("radio", { name: /card \/ debit card/i }));
  await user.type(screen.getByLabelText("Demo cardholder"), "Demo Customer");
  await user.type(screen.getByLabelText("Demo card number"), "4242424242424242");
  await user.type(screen.getByLabelText("Demo expiry"), "12/30");
  await user.type(screen.getByLabelText("Demo security code"), "123");
  await user.click(screen.getByRole("button", { name: /review booking/i }));
}

describe("fixed checkout development payment flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    window.localStorage.clear();
    window.sessionStorage.clear();
    mocks.checkServiceability.mockResolvedValue({ data: { serviceable: true }, source: "api" });
    mocks.createCheckoutIntent.mockResolvedValue(intent);
  });

  it("keeps a partial booking, retries only capture with one key, and shows receipt after CAPTURED", async () => {
    mocks.captureDevelopmentPayment.mockRejectedValueOnce(new Error("Provider temporarily unavailable.")).mockResolvedValueOnce(receipt);
    const user = userEvent.setup();
    render(<CheckoutPage />);
    await reachCardReview(user);

    await user.click(screen.getByRole("button", { name: /place booking & complete demo payment/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/booking WHYX-SR-1 is saved, but demo payment was not confirmed/i);
    expect(screen.queryByRole("heading", { name: /demo payment received/i })).not.toBeInTheDocument();
    expect(mocks.clearCart).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /retry demo payment/i }));

    expect(await screen.findByRole("heading", { name: /demo payment received/i })).toBeInTheDocument();
    expect(mocks.createCheckoutIntent).toHaveBeenCalledOnce();
    expect(mocks.captureDevelopmentPayment).toHaveBeenCalledTimes(2);
    const createKey = mocks.createCheckoutIntent.mock.calls[0]?.[0]?.idempotencyKey;
    expect(createKey).toMatch(/^web-checkout-/);
    expect(mocks.captureDevelopmentPayment.mock.calls.map((call) => call[1])).toEqual([createKey, createKey]);
    expect(JSON.stringify(mocks.createCheckoutIntent.mock.calls[0]?.[0])).not.toMatch(/4242424242424242|demo\.customer@upi|cardCvv|cardNumber|upiId/);
    expect(mocks.clearCart).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /continue to order confirmation/i }));
    expect(mocks.clearCart).toHaveBeenCalledOnce();
    expect(mocks.replace).toHaveBeenCalledWith("/checkout/confirmation?booking=booking-1");
  }, 15_000);

  it("does not resume a same-total pending booking when the cart fingerprint differs", async () => {
    const staleSnapshot: CheckoutSnapshot = {
      address: { label: "Home", recipientName: "Demo Customer", mobile: "9876543210", house: "12A", street: "Temple Road", city: "Mysuru", state: "Karnataka", pincode: "570017" },
      scheduledDate: "2026-08-20",
      timeSlot: "08:00 – 10:00",
      paymentMethod: "DEVELOPMENT_PROVIDER",
      items: [{ serviceId: "different-service", serviceSlug: "cleaning", variantId: "different-variant", quantity: 1, addonIds: [] }],
    };
    const fingerprint = checkoutFingerprint(staleSnapshot);
    window.sessionStorage.setItem("whyx-checkout-idempotency-v1", JSON.stringify({ idempotencyKey: "old-attempt-key", fingerprint }));
    window.sessionStorage.setItem("whyx-pending-demo-payment-v1", JSON.stringify({ idempotencyKey: "old-attempt-key", fingerprint, instrument: "CARD", intent, snapshot: staleSnapshot }));

    render(<CheckoutPage />);
    expect(await screen.findByRole("heading", { name: /where should the professional arrive/i })).toBeInTheDocument();
    await waitFor(() => expect(window.sessionStorage.getItem("whyx-pending-demo-payment-v1")).toBeNull());
    expect(screen.queryByText(/already exists with payment pending/i)).not.toBeInTheDocument();
  });

  it("restores a matching partial attempt once even when the cart context returns a fresh array", async () => {
    const matchingSnapshot: CheckoutSnapshot = {
      address: { label: "Home", recipientName: "Demo Customer", mobile: "9876543210", house: "12A", street: "Temple Road", city: "Mysuru", state: "Karnataka", pincode: "570017" },
      scheduledDate: "2026-08-20",
      timeSlot: "08:00 – 10:00",
      paymentMethod: "DEVELOPMENT_PROVIDER",
      items: [{ serviceId: "service-1", serviceSlug: "plumbing", variantId: "variant-1", quantity: 1, addonIds: [] }],
    };
    const fingerprint = checkoutFingerprint(matchingSnapshot);
    window.sessionStorage.setItem("whyx-checkout-idempotency-v1", JSON.stringify({ idempotencyKey: "matching-attempt-key", fingerprint }));
    window.sessionStorage.setItem("whyx-pending-demo-payment-v1", JSON.stringify({ idempotencyKey: "matching-attempt-key", fingerprint, instrument: "CARD", intent, snapshot: matchingSnapshot }));

    render(<CheckoutPage />);
    expect(await screen.findByRole("heading", { name: /one last check/i })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/booking WHYX-SR-1 already exists with payment pending/i);
    expect(screen.getByRole("button", { name: /retry demo payment/i })).toBeInTheDocument();
    expect(mocks.createCheckoutIntent).not.toHaveBeenCalled();
    expect(mocks.captureDevelopmentPayment).not.toHaveBeenCalled();
  });
});
