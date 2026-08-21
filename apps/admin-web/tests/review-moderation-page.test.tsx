import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({
  getAdminReviews: vi.fn(),
  approveAdminReview: vi.fn(),
  rejectAdminReview: vi.fn(),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    session: { accessToken: "admin-token" },
    can: () => true,
  }),
}));

vi.mock("@/lib/reviews-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/reviews-api")>();
  return { ...actual, ...apiMocks };
});

import { ReviewModerationPage } from "@/components/reviews/review-moderation-page";

const queue = {
  summary: { pending: 1, approved: 4, rejected: 2 },
  items: [{
    id: "review-1",
    overallRating: 5,
    professionalismRating: 5,
    qualityRating: 4,
    punctualityRating: 5,
    reviewText: "Careful work and good cleanup.",
    approved: false,
    approvedAt: null,
    rejectedAt: null,
    moderationNote: null,
    createdAt: "2026-08-14T10:00:00.000Z",
    moderationStatus: "pending",
    customer: { id: "customer-1", name: "Asha Menon", mobile: "9876543210" },
    serviceRequest: {
      id: "booking-1",
      reference: "WHYX-SR-2026-0001",
      status: "COMPLETED",
      scheduledStart: "2026-08-14T04:30:00.000Z",
      items: [{ id: "item-1", catalogueServiceId: "service-1", serviceName: "Deep cleaning", serviceCode: "CLEAN", variantName: "2 BHK" }],
    },
  }],
};

describe("ReviewModerationPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.getAdminReviews.mockResolvedValue(queue);
    apiMocks.approveAdminReview.mockResolvedValue({ ...queue, items: [], summary: { pending: 0, approved: 5, rejected: 2 } });
    apiMocks.rejectAdminReview.mockResolvedValue({ ...queue, items: [], summary: { pending: 0, approved: 4, rejected: 3 } });
  });

  it("loads pending reviews and approves one with a moderation note", async () => {
    render(<ReviewModerationPage />);

    expect(await screen.findByRole("heading", { name: "Review moderation" })).toBeVisible();
    expect(screen.getByText("Careful work and good cleanup.")).toBeVisible();
    expect(screen.getByText("WHYX-SR-2026-0001")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Moderation note"), { target: { value: "Verified from booking context." } });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => expect(apiMocks.approveAdminReview).toHaveBeenCalledWith(
      "review-1",
      "Verified from booking context.",
      "admin-token",
    ));
    expect(await screen.findByText("Review approved. Service rating will reflect it.")).toBeVisible();
  });

  it("switches queues and rejects a pending review", async () => {
    render(<ReviewModerationPage />);
    expect(await screen.findByText("Careful work and good cleanup.")).toBeVisible();

    fireEvent.click(screen.getByRole("tab", { name: "Rejected 2" }));
    await waitFor(() => expect(apiMocks.getAdminReviews).toHaveBeenCalledWith("rejected", "admin-token", expect.any(AbortSignal)));

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(apiMocks.rejectAdminReview).toHaveBeenCalledWith("review-1", "", "admin-token"));
  });
});
