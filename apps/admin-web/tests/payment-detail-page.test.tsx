import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getPaymentOperationsDetail = vi.hoisted(() => vi.fn());
vi.mock("@/components/auth/auth-provider", () => ({ useAuth: () => ({ session: { accessToken: "token" }, can: () => true }) }));
vi.mock("@/lib/operations-detail-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/operations-detail-api")>()),
  getPaymentOperationsDetail,
}));

import { PaymentDetailPage } from "@/components/operations-detail/payment-detail-page";

describe("payment operations workspace", () => {
  beforeEach(() => getPaymentOperationsDetail.mockReset().mockResolvedValue({
    id: "payment-1", reference: "WHYX-PAY-1", amountPaise: 118000, currency: "INR", provider: "razorpay", providerTransactionId: "provider-transaction-1", method: "UPI", status: "CAPTURED", reconciliationStatus: "MATCHED", createdAt: "2026-08-13T10:00:00.000Z", updatedAt: "2026-08-13T10:05:00.000Z",
    transactions: [{ id: "transaction-1", fromStatus: "AUTHORIZED", toStatus: "CAPTURED", providerTransactionId: "provider-transaction-1", amountPaise: 118000, createdAt: "2026-08-13T10:01:00.000Z" }],
    refunds: [{ id: "refund-1", reference: "WHYX-REF-1", amountPaise: 18000, status: "REFUNDED", reason: "Approved adjustment", providerTransactionId: "refund-provider-1", createdAt: "2026-08-13T11:00:00.000Z", updatedAt: "2026-08-13T11:05:00.000Z" }],
    customer: { id: "customer-1", name: "Asha Menon", mobile: "9876543210", email: null, status: "ACTIVE" },
    serviceRequest: { id: "booking-1", reference: "WHYX-SR-1", status: "COMPLETED", grandTotalPaise: 150000, amountPaidPaise: 118000, currency: "INR", items: [{ id: "item-1", serviceName: "Furniture repair", variantName: null, quantity: 1, lineTotalPaise: 150000 }], invoice: null },
    outstandingPaise: 32000,
    reconciliation: { settlementReference: "SETTLEMENT-1", note: "Matched to payout.", reconciledAt: "2026-08-13T12:00:00.000Z", reconciledBy: { id: "accounts-1", name: "Nikhil" } },
    refundCapability: { enabled: false, reason: "Refund creation is unavailable because no production payment-provider refund command is configured." },
  }));

  it("shows transaction, refund, reconciliation and honest disabled-refund state", async () => {
    render(<PaymentDetailPage paymentId="payment-1" />);
    expect(await screen.findByRole("heading", { name: "Payment record", level: 1 })).toBeVisible();
    expect(screen.getByText("Authorized → Captured")).toBeVisible();
    expect(screen.getByText("WHYX-REF-1")).toBeVisible();
    expect(screen.getByText("SETTLEMENT-1")).toBeVisible();
    expect(screen.getByText("Refund creation disabled")).toBeVisible();
    expect(screen.queryByRole("button", { name: /refund/i })).not.toBeInTheDocument();
  });
});
