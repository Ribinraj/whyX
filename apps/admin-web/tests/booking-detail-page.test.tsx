import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BookingDetail } from "@/lib/operations-detail-api";

const apiMocks = vi.hoisted(() => ({
  getBookingOperationsDetail: vi.fn(),
  addBookingInternalNote: vi.fn(),
  cancelAdminBooking: vi.fn(),
  approveBookingReview: vi.fn(),
  fetchPrivateOperationsMedia: vi.fn(),
  getAssignableEmployees: vi.fn(),
  assignBookingEmployee: vi.fn(),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    session: { accessToken: "live-admin-token", user: { name: "Manager" } },
    can: () => true,
  }),
}));
vi.mock("@/lib/operations-detail-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/operations-detail-api")>();
  return { ...actual, ...apiMocks };
});

import { BookingDetailPage } from "@/components/operations-detail/booking-detail-page";

const booking = {
  id: "booking-1",
  reference: "WHYX-SR-2026-0001",
  source: "CART",
  status: "ASSIGNED",
  addressSnapshot: { houseBuilding: "12", street: "First Main", locality: "Gokulam", city: "Mysuru", state: "Karnataka", pincode: "570002" },
  scheduledStart: "2026-08-14T04:30:00.000Z",
  scheduledEnd: "2026-08-14T06:30:00.000Z",
  timezone: "Asia/Kolkata",
  subtotalPaise: 100000,
  discountPaise: 0,
  taxPaise: 18000,
  additionalWorkPaise: 0,
  grandTotalPaise: 118000,
  amountPaidPaise: 118000,
  currency: "INR",
  cancellationReason: null,
  customerClosedAt: null,
  createdAt: "2026-08-13T10:00:00.000Z",
  updatedAt: "2026-08-13T10:00:00.000Z",
  customer: { id: "customer-1", name: "Asha Menon", mobile: "9876543210", email: "asha@example.com", mobileVerified: true, status: "ACTIVE" },
  pincode: { id: "pin-1", code: "570002", locality: "Gokulam" },
  quoteRequest: null,
  quotation: null,
  items: [{ id: "line-1", serviceName: "Furniture repair", serviceCode: "FURN", variantName: null, quantity: 1, unitPricePaise: 100000, taxRateBps: 1800, lineSubtotalPaise: 100000, lineTaxPaise: 18000, lineTotalPaise: 118000, addons: [] }],
  assignments: [],
  statusHistory: [{ id: "history-1", fromStatus: "AWAITING_ASSIGNMENT", toStatus: "ASSIGNED", reason: "Technician allocated", metadata: null, actor: { id: "manager-1", actorType: "SYSTEM_USER", name: "Priya Rao" }, createdAt: "2026-08-13T10:05:00.000Z" }],
  notes: [],
  photos: [{ id: "photo-1", photoType: "BEFORE", caption: "Chair damage", latitude: null, longitude: null, capturedAt: "2026-08-13T10:10:00.000Z", createdAt: "2026-08-13T10:10:00.000Z", media: { id: "asset-1", mediaType: "IMAGE", mimeType: "image/jpeg", extension: "jpg", sizeBytes: 2000, createdAt: "2026-08-13T10:10:00.000Z", contentUrl: "/media/assets/asset-1/content" } }],
  additionalWork: [],
  payments: [],
  invoice: null,
  review: null,
  capabilities: { canAddInternalNote: true, canReadServiceProofs: true, canCancel: true },
} as unknown as BookingDetail;

describe("booking operations workspace", () => {
  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:service-proof") });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    apiMocks.getBookingOperationsDetail.mockReset().mockResolvedValue(booking);
    apiMocks.addBookingInternalNote.mockReset().mockResolvedValue({ id: "note-1" });
    apiMocks.cancelAdminBooking.mockReset().mockResolvedValue({ ...booking, status: "CANCELLED", capabilities: { ...booking.capabilities, canCancel: false } });
    apiMocks.approveBookingReview.mockReset().mockResolvedValue(booking);
    apiMocks.fetchPrivateOperationsMedia.mockReset().mockResolvedValue(new Blob(["proof"], { type: "image/jpeg" }));
    apiMocks.getAssignableEmployees.mockReset().mockResolvedValue([{
      id: "employee-1",
      employeeCode: "WHYX-E-001",
      employmentType: "IN_HOUSE",
      available: true,
      systemUser: { id: "user-1", name: "Ravi In-house", mobile: "9000000003" },
    }]);
    apiMocks.assignBookingEmployee.mockReset().mockResolvedValue({ id: "assignment-1" });
  });

  it("shows the commercial record and loads proof with an authenticated blob", async () => {
    render(<BookingDetailPage bookingId="booking-1" />);
    expect(await screen.findByRole("heading", { name: "Furniture repair", level: 1 })).toBeVisible();
    expect(screen.getByText("Asha Menon")).toBeVisible();
    expect(screen.getByText("Technician allocated", { exact: false })).toBeVisible();
    expect(await screen.findByAltText("Before service proof 1 for WHYX-SR-2026-0001")).toHaveAttribute("src", "blob:service-proof");
    expect(apiMocks.fetchPrivateOperationsMedia).toHaveBeenCalledWith(booking.photos[0]?.media, "live-admin-token", expect.any(AbortSignal));
  });

  it("adds an internal note and sends an explicit confirmed cancellation", async () => {
    render(<BookingDetailPage bookingId="booking-1" />);
    await screen.findByRole("heading", { name: "Operations notes" });
    fireEvent.change(screen.getByLabelText(/New internal note/), { target: { value: "Call customer before dispatch." } });
    fireEvent.click(screen.getByRole("button", { name: "Add internal note" }));
    await waitFor(() => expect(apiMocks.addBookingInternalNote).toHaveBeenCalledWith("booking-1", "Call customer before dispatch.", "live-admin-token"));
    await waitFor(() => expect(apiMocks.getBookingOperationsDetail).toHaveBeenCalledTimes(2));

    fireEvent.change(screen.getByLabelText(/Cancellation reason/), { target: { value: "Customer requested cancellation after reschedule." } });
    fireEvent.click(screen.getByLabelText("I reviewed assignment, service progress, and payment/refund impact."));
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    await waitFor(() => expect(apiMocks.cancelAdminBooking).toHaveBeenCalledWith("booking-1", "Customer requested cancellation after reschedule.", "live-admin-token"));
    expect(await screen.findByText("Booking cancelled through the legal status transition and audit trail.")).toBeVisible();
  });

  it("discovers pincode-eligible professionals and records an assignment", async () => {
    render(<BookingDetailPage bookingId="booking-1" />);
    expect(await screen.findByRole("heading", { name: "Assign an eligible professional" })).toBeVisible();
    await waitFor(() => expect(apiMocks.getAssignableEmployees).toHaveBeenCalledWith(booking, "live-admin-token", expect.any(AbortSignal)));
    fireEvent.change(screen.getByLabelText(/Professional/), { target: { value: "employee-1" } });
    fireEvent.change(screen.getByLabelText(/Assignment note/), { target: { value: "Primary Mysuru dispatch" } });
    fireEvent.click(screen.getByRole("button", { name: "Assign professional" }));

    await waitFor(() => expect(apiMocks.assignBookingEmployee).toHaveBeenCalledWith(
      "booking-1",
      { employeeId: "employee-1", reason: "Primary Mysuru dispatch" },
      "live-admin-token",
    ));
    expect(await screen.findByText("Professional assigned to this booking.")).toBeVisible();
  });

  it("approves a pending customer review for public display", async () => {
    const pendingReviewBooking = {
      ...booking,
      review: {
        id: "review-1",
        overallRating: 5,
        professionalismRating: 5,
        qualityRating: 4,
        punctualityRating: 5,
        reviewText: "Careful work and good cleanup.",
        approved: false,
        approvedAt: null,
        approvedByUserId: null,
        createdAt: "2026-08-14T10:00:00.000Z",
      },
    };
    apiMocks.getBookingOperationsDetail.mockResolvedValueOnce(pendingReviewBooking);
    apiMocks.approveBookingReview.mockResolvedValueOnce({
      ...pendingReviewBooking,
      review: {
        ...pendingReviewBooking.review,
        approved: true,
        approvedAt: "2026-08-14T10:30:00.000Z",
      },
    });

    render(<BookingDetailPage bookingId="booking-1" />);
    expect(await screen.findByRole("heading", { name: "Review moderation" })).toBeVisible();
    expect(screen.getByText("Pending")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Approve public review" }));

    await waitFor(() => expect(apiMocks.approveBookingReview).toHaveBeenCalledWith("booking-1", "live-admin-token"));
    expect(await screen.findByText("Customer review approved for public service rating.")).toBeVisible();
    expect(screen.getByText("Approved")).toBeVisible();
  });
});
