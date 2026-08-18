import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getCustomerOperationsDetail = vi.hoisted(() => vi.fn());
vi.mock("@/components/auth/auth-provider", () => ({ useAuth: () => ({ session: { accessToken: "token" }, can: () => true }) }));
vi.mock("@/lib/operations-detail-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/operations-detail-api")>()),
  getCustomerOperationsDetail,
}));

import { CustomerDetailPage } from "@/components/operations-detail/customer-detail-page";

describe("customer operations workspace", () => {
  beforeEach(() => getCustomerOperationsDetail.mockReset().mockResolvedValue({
    id: "customer-1", name: "Asha Menon", mobile: "9876543210", mobileVerified: true, email: "asha@example.com", profileImage: null, status: "ACTIVE", lastLoginAt: null, createdAt: "2026-08-01T10:00:00.000Z", updatedAt: "2026-08-13T10:00:00.000Z", deletedAt: null,
    addresses: [
      { id: "active-address", label: "Home", recipientName: "Asha", mobile: "9876543210", houseBuilding: "12", street: "First Main", landmark: null, locality: "Gokulam", city: "Mysuru", state: "Karnataka", pincode: "570002", isDefault: true, createdAt: "2026-08-01T10:00:00.000Z", updatedAt: "2026-08-01T10:00:00.000Z", deletedAt: null },
      { id: "deleted-address", label: "Old home", recipientName: "Asha", mobile: "9876543210", houseBuilding: "4", street: null, landmark: null, locality: "Vijayanagar", city: "Mysuru", state: "Karnataka", pincode: "570017", isDefault: false, createdAt: "2026-07-01T10:00:00.000Z", updatedAt: "2026-08-02T10:00:00.000Z", deletedAt: "2026-08-02T10:00:00.000Z" },
    ],
    serviceRequests: [], quoteRequests: [], payments: [], notifications: [{ id: "notification-1", event: "BOOKING_CREATED", channel: "IN_APP", title: "Booking received", body: "Your booking was received.", status: "SENT", sentAt: "2026-08-13T10:00:00.000Z", readAt: null, error: null, createdAt: "2026-08-13T10:00:00.000Z" }],
    activity: [{ id: "activity-1", kind: "NOTIFICATION", title: "Booking received", detail: "In App · Sent", occurredAt: "2026-08-13T10:00:00.000Z", actor: null, entityId: "notification-1" }],
    summary: { bookingCount: 0, quoteCount: 0, paymentCount: 0, notificationCount: 1, capturedPaise: 0 },
  }));

  it("shows active and soft-deleted addresses plus real notification activity", async () => {
    render(<CustomerDetailPage customerId="customer-1" />);
    expect(await screen.findByRole("heading", { name: /Asha Menon/, level: 1 })).toBeVisible();
    expect(screen.getByText("Home")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Deleted addresses" })).toBeVisible();
    expect(screen.getByText("Old home")).toBeVisible();
    expect(screen.getAllByText("Booking received").length).toBeGreaterThanOrEqual(1);
  });
});
