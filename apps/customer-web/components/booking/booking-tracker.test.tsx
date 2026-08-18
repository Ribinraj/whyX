import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingTracker } from "@/components/booking/booking-tracker";
import { confirmBookingCompletion, getBooking } from "@/lib/api";
import type { Booking } from "@/lib/types";

vi.mock("@/lib/api", () => ({ getBooking: vi.fn(), confirmBookingCompletion: vi.fn() }));
vi.mock("@/components/booking/booking-review", () => ({
  BookingReviewCard: ({ bookingId }: { bookingId: string }) => <div data-testid="booking-review">Review for {bookingId}</div>,
}));

const booking: Booking = {
  id: "booking-1",
  reference: "WHYX-SR-0001",
  serviceName: "Home cleaning",
  serviceImage: "/images/services/home-cleaning.webp",
  scheduledDate: "2026-08-13",
  timeSlot: "10:00 AM – 12:00 PM",
  address: "Mysuru, Karnataka 570001",
  totalPaise: 50_000,
  paymentStatus: "CAPTURED",
  status: "COMPLETED",
  timeline: [],
  createdAt: "2026-08-12T10:00:00.000Z",
  source: "api",
};

describe("BookingTracker live lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(confirmBookingCompletion).mockResolvedValue(booking);
  });

  it("shows reviews only for a completed live booking", async () => {
    vi.mocked(getBooking).mockResolvedValue(booking);
    render(<BookingTracker id={booking.id} />);
    expect(await screen.findByTestId("booking-review")).toHaveTextContent(booking.id);
  });

  it.each([
    ["an active booking", { ...booking, status: "WORK_IN_PROGRESS" as const }],
    ["a seed review record", { ...booking, source: "seed" as const }],
  ])("does not show the form for %s", async (_description, hiddenBooking) => {
    vi.mocked(getBooking).mockResolvedValue(hiddenBooking);
    render(<BookingTracker id={hiddenBooking.id} />);
    await screen.findByRole("heading", { name: hiddenBooking.serviceName });
    expect(screen.queryByTestId("booking-review")).not.toBeInTheDocument();
  });

  it("lets the customer confirm employee-completed work and then exposes the final record", async () => {
    const awaitingConfirmation: Booking = {
      ...booking,
      status: "CUSTOMER_CONFIRMATION_PENDING",
      professional: {
        name: "Ravi In-house",
        role: "WhyX professional",
        maskedMobile: "+91 9000000003",
      },
    };
    vi.mocked(getBooking).mockResolvedValue(awaitingConfirmation);
    vi.mocked(confirmBookingCompletion).mockResolvedValue(booking);

    render(<BookingTracker id={booking.id} />);
    expect(await screen.findByRole("heading", { name: "Confirm the completed work" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Ravi In-house" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Confirm service completion" }));

    await waitFor(() => expect(confirmBookingCompletion).toHaveBeenCalledWith(booking.id));
    expect(await screen.findByText(/invoice and final service record are now available/i)).toBeVisible();
    expect(await screen.findByTestId("booking-review")).toBeVisible();
  });
});
