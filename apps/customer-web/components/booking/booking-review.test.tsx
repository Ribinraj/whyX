import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingReviewCard } from "@/components/booking/booking-review";
import { createBookingReview, getBookingReview } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  createBookingReview: vi.fn(),
  getBookingReview: vi.fn(),
}));

const review = {
  id: "review-1",
  serviceRequestId: "booking-1",
  customerId: "customer-1",
  overallRating: 5,
  professionalismRating: 4,
  qualityRating: 5,
  punctualityRating: 3,
  reviewText: "Careful work and a clear explanation.",
  createdAt: "2026-08-13T10:00:00.000Z",
};

describe("BookingReviewCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows a loading state while checking for an existing review", () => {
    vi.mocked(getBookingReview).mockImplementation(() => new Promise(() => undefined));
    render(<BookingReviewCard bookingId="booking-1" />);
    expect(screen.getByLabelText("Loading booking review")).toHaveAttribute("aria-busy", "true");
  });

  it("submits a required overall rating with optional detail scores and text", async () => {
    vi.mocked(getBookingReview).mockResolvedValue(null);
    vi.mocked(createBookingReview).mockResolvedValue(review);
    const user = userEvent.setup();
    render(<BookingReviewCard bookingId="booking-1" />);

    await screen.findByRole("heading", { name: "How did the work hold up?" });
    await user.click(screen.getByRole("button", { name: "5 stars" }));
    await user.selectOptions(screen.getByLabelText(/Professionalism/), "4");
    await user.selectOptions(screen.getByLabelText(/Work quality/), "5");
    await user.type(screen.getByLabelText(/Review note/), "  Careful work and a clear explanation.  ");
    await user.click(screen.getByRole("button", { name: "Save review" }));

    await waitFor(() => expect(createBookingReview).toHaveBeenCalledWith("booking-1", {
      overallRating: 5,
      professionalismRating: 4,
      qualityRating: 5,
      punctualityRating: undefined,
      reviewText: "Careful work and a clear explanation.",
    }));
    expect(await screen.findByText("Review received")).toBeInTheDocument();
    expect(screen.getByText("5 / 5 overall")).toBeInTheDocument();
  });

  it("requires an overall score before sending the form", async () => {
    vi.mocked(getBookingReview).mockResolvedValue(null);
    const user = userEvent.setup();
    render(<BookingReviewCard bookingId="booking-1" />);
    await screen.findByRole("heading", { name: "How did the work hold up?" });
    await user.click(screen.getByRole("button", { name: "Save review" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose an overall rating from 1 to 5 stars.");
    expect(createBookingReview).not.toHaveBeenCalled();
  });

  it("renders an existing review as the success state", async () => {
    vi.mocked(getBookingReview).mockResolvedValue(review);
    render(<BookingReviewCard bookingId="booking-1" />);
    expect(await screen.findByText("Review received")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save review" })).not.toBeInTheDocument();
    expect(screen.getByText(review.reviewText)).toBeInTheDocument();
  });

  it("offers a retry when the review cannot be loaded", async () => {
    vi.mocked(getBookingReview).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(null);
    const user = userEvent.setup();
    render(<BookingReviewCard bookingId="booking-1" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Your review could not be loaded");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "How did the work hold up?" })).toBeInTheDocument();
  });
});
