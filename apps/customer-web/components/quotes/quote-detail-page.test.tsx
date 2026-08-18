import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuoteDetailPage } from "@/components/quotes/quote-detail-page";
import { useAuth } from "@/components/auth/auth-provider";
import {
  acceptQuoteRequest,
  addQuoteInformation,
  fetchPrivateQuoteMedia,
  getQuoteRequest,
  rejectQuoteRequest,
  requestQuoteRevision,
} from "@/lib/api";
import type { Booking, QuoteRequestDetail } from "@/lib/types";

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));
vi.mock("@/components/auth/auth-provider", () => ({ useAuth: vi.fn() }));
vi.mock("@/lib/api", () => ({
  getQuoteRequest: vi.fn(),
  addQuoteInformation: vi.fn(),
  fetchPrivateQuoteMedia: vi.fn(),
  acceptQuoteRequest: vi.fn(),
  rejectQuoteRequest: vi.fn(),
  requestQuoteRevision: vi.fn(),
}));

const authenticated = {
  profile: { id: "customer-1", name: "Live Customer", mobile: "9876543210", mobileVerified: true },
  hydrated: true,
  sessionStatus: "authenticated" as const,
  revalidateSession: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
};

const actor = { id: "admin-1", name: "WhyX Administrator", actorType: "SYSTEM_USER" as const };
const revisionOne = {
  id: "revision-1",
  revisionNumber: 1,
  subtotalPaise: 125000,
  discountPaise: 5000,
  taxPaise: 22500,
  totalPaise: 142500,
  currency: "INR",
  terms: "Initial chair repair scope.",
  validUntil: "2027-08-27T18:29:59.999Z",
  createdAt: "2026-08-13T10:00:00.000Z",
  createdBy: actor,
  items: [{ id: "item-1", description: "Chair repair labour", quantity: 1, unitPricePaise: 125000, taxRateBps: 1800, lineSubtotalPaise: 125000, lineTaxPaise: 22500, lineTotalPaise: 147500 }],
};
const revisionTwo = {
  id: "revision-2",
  revisionNumber: 2,
  subtotalPaise: 160000,
  discountPaise: 8000,
  taxPaise: 28800,
  totalPaise: 180800,
  currency: "INR",
  terms: "Includes hardwood reinforcement and matching stain.",
  validUntil: "2027-08-27T18:29:59.999Z",
  createdAt: "2026-08-13T12:00:00.000Z",
  createdBy: actor,
  items: [{ id: "item-2", description: "Chair repair and reinforcement", quantity: 1, unitPricePaise: 160000, taxRateBps: 1800, lineSubtotalPaise: 160000, lineTaxPaise: 28800, lineTotalPaise: 188800 }],
};

const quote = {
  id: "quote-1",
  reference: "WHYX-QR-2026-0001",
  status: "QUOTED",
  rejectionReason: null,
  addressSnapshot: { city: "Mysuru", pincode: "570001" },
  createdAt: "2026-08-13T09:00:00.000Z",
  updatedAt: "2026-08-13T12:00:00.000Z",
  service: { id: "service-1", name: "Custom Furniture Repair", code: "FURNITURE", slug: "custom-furniture-repair" },
  answers: [{ id: "answer-1", value: "Chair leg is split.", field: { id: "field-1", label: "What needs repair?", fieldKey: "repair_description", fieldType: "TEXTAREA" }, media: [] }],
  media: [{ id: "asset-1", mediaType: "IMAGE", mimeType: "image/webp", extension: "webp", sizeBytes: 112288, createdAt: "2026-08-13T09:00:00.000Z", contentUrl: "/media/assets/asset-1/content" }],
  messages: [
    { id: "message-1", actorType: "SYSTEM_USER", actorId: "admin-1", actor, message: "Is the matching chair available?", media: [], createdAt: "2026-08-13T09:30:00.000Z" },
    { id: "message-2", actorType: "CUSTOMER", actorId: "customer-1", actor: { id: "customer-1", name: "Live Customer", actorType: "CUSTOMER" }, message: "Yes, it is available.", media: [], createdAt: "2026-08-13T09:40:00.000Z" },
  ],
  statusHistory: [{ id: "history-1", fromStatus: null, toStatus: "SUBMITTED", reason: null, actor: { id: "customer-1", name: "Live Customer", actorType: "CUSTOMER" }, createdAt: "2026-08-13T09:00:00.000Z" }],
  quotations: [{ id: "quotation-1", status: "SENT", currentRevision: revisionTwo, revisions: [revisionTwo, revisionOne], acceptedAt: null, rejectedAt: null, rejectionReason: null }],
  serviceRequests: [],
} satisfies QuoteRequestDetail;

const booking = {
  id: "booking-1",
  reference: "WHYX-SR-1",
  serviceName: "Chair repair and reinforcement",
  serviceImage: "/images/services/furniture-repairs.webp",
  scheduledDate: "2027-08-20",
  timeSlot: "10:00 AM – 12:00 PM",
  address: "Mysuru, Karnataka 570001",
  totalPaise: 180800,
  paymentStatus: "CAPTURED",
  status: "CONFIRMED",
  timeline: [],
  createdAt: "2026-08-13T12:30:00.000Z",
  source: "api",
} satisfies Booking;

describe("customer quotation detail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    vi.mocked(useAuth).mockReturnValue(authenticated);
    vi.mocked(getQuoteRequest).mockResolvedValue(quote);
    vi.mocked(acceptQuoteRequest).mockResolvedValue(booking);
    vi.mocked(rejectQuoteRequest).mockResolvedValue({ ...quote, status: "REJECTED" });
    vi.mocked(fetchPrivateQuoteMedia).mockResolvedValue(new Blob(["private image"], { type: "image/webp" }));
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:quote-evidence") });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  });

  it("shows the current offer, historic revision, conversation, and private evidence metadata", async () => {
    render(<QuoteDetailPage quoteId={quote.id} />);

    expect(await screen.findByRole("heading", { name: "Custom Furniture Repair" })).toBeVisible();
    expect(screen.getAllByText("Revision 2").length).toBeGreaterThan(0);
    expect(screen.getByText(/Revision 1/)).toBeVisible();
    expect(screen.getByText("Is the matching chair available?")).toBeVisible();
    expect(screen.getByText("Yes, it is available.")).toBeVisible();
    expect(screen.getByText("image/webp")).toBeVisible();
    expect(screen.getByText("110 KB")).toBeVisible();
    expect(screen.getByText(/Later revisions never overwrite earlier paise values/)).toBeVisible();
    expect(await screen.findByRole("img", { name: "Quotation evidence 1" })).toHaveAttribute("src", "blob:quote-evidence");
    expect(fetchPrivateQuoteMedia).toHaveBeenCalledWith(quote.media[0], expect.any(AbortSignal));
  });

  it("accepts the current revision with the selected IST schedule and development capture opt-in", async () => {
    render(<QuoteDetailPage quoteId={quote.id} />);
    await screen.findByRole("heading", { name: "Review revision 2" });
    fireEvent.change(screen.getByLabelText("Preferred visit"), { target: { value: "2027-08-20T10:00" } });
    fireEvent.click(screen.getByRole("button", { name: /Accept/ }));

    await waitFor(() => expect(acceptQuoteRequest).toHaveBeenCalledOnce());
    expect(acceptQuoteRequest).toHaveBeenCalledWith(quote.id, expect.objectContaining({
      scheduledStart: "2027-08-20T04:30:00.000Z",
      captureDevelopmentPayment: true,
      idempotencyKey: expect.stringMatching(/^quote:quote-1:/),
    }));
    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith(`/bookings/${booking.id}`));
  });

  it("sends the requested customer information and leaves immutable revisions untouched", async () => {
    const moreInfo = { ...quote, status: "MORE_INFO_REQUIRED" as const };
    const underReview = { ...moreInfo, status: "UNDER_REVIEW" as const, messages: [...moreInfo.messages, { id: "message-3", actorType: "CUSTOMER" as const, actorId: "customer-1", actor: { id: "customer-1", name: "Live Customer", actorType: "CUSTOMER" as const }, message: "The matching chair is at home.", media: [], createdAt: "2026-08-13T13:00:00.000Z" }] };
    vi.mocked(getQuoteRequest).mockResolvedValue(moreInfo);
    vi.mocked(addQuoteInformation).mockResolvedValue(underReview);

    render(<QuoteDetailPage quoteId={quote.id} />);
    expect(await screen.findByRole("heading", { name: "Add the requested information" })).toBeVisible();
    fireEvent.change(screen.getByLabelText("Your reply"), { target: { value: "The matching chair is at home." } });
    fireEvent.click(screen.getByRole("button", { name: "Send information" }));

    await waitFor(() => expect(addQuoteInformation).toHaveBeenCalledWith(quote.id, "The matching chair is at home."));
    expect(await screen.findByText(/information was sent/i)).toBeVisible();
    expect(screen.getByText(/Revision 1/)).toBeVisible();
  });

  it("requests a new revision with a required message without editing historic offers", async () => {
    const revisionRequested = {
      ...quote,
      status: "MORE_INFO_REQUIRED" as const,
      messages: [...quote.messages, { id: "message-3", actorType: "CUSTOMER" as const, actorId: "customer-1", actor: { id: "customer-1", name: "Live Customer", actorType: "CUSTOMER" as const }, message: "Please remove polishing from the scope.", media: [], createdAt: "2026-08-13T13:00:00.000Z" }],
      statusHistory: [...quote.statusHistory, { id: "history-2", fromStatus: "QUOTED" as const, toStatus: "MORE_INFO_REQUIRED" as const, reason: "Customer requested a quotation revision", actor: { id: "customer-1", name: "Live Customer", actorType: "CUSTOMER" as const }, createdAt: "2026-08-13T13:00:00.000Z" }],
    };
    vi.mocked(requestQuoteRevision).mockResolvedValue(revisionRequested);

    render(<QuoteDetailPage quoteId={quote.id} />);
    await screen.findByRole("heading", { name: "Review revision 2" });
    fireEvent.change(screen.getByLabelText("Requested changes"), { target: { value: "Please remove polishing from the scope." } });
    fireEvent.click(screen.getByRole("button", { name: "Request a revision" }));

    await waitFor(() => expect(requestQuoteRevision).toHaveBeenCalledWith(quote.id, "Please remove polishing from the scope."));
    expect(await screen.findByRole("heading", { name: "WhyX is reviewing your requested changes." })).toBeVisible();
    expect(screen.getByText(/Revision 1/)).toBeVisible();
    expect(screen.queryByRole("button", { name: /Accept ₹/ })).not.toBeInTheDocument();
  });

  it("requires a reason and a second explicit confirmation before declining", async () => {
    render(<QuoteDetailPage quoteId={quote.id} />);
    await screen.findByRole("heading", { name: "Review revision 2" });

    fireEvent.click(screen.getByRole("button", { name: "Decline quotation" }));
    expect(rejectQuoteRequest).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog", { name: "Decline revision 2?" });
    expect(dialog).toBeVisible();
    fireEvent.change(screen.getByLabelText("Reason for declining"), { target: { value: "I no longer need this repair service." } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm decline" }));

    await waitFor(() => expect(rejectQuoteRequest).toHaveBeenCalledWith(quote.id, "I no longer need this repair service."));
    expect(await screen.findByText(/reason was recorded/i)).toBeVisible();
  });

  it("reuses one acceptance key across a transport retry", async () => {
    vi.mocked(acceptQuoteRequest)
      .mockRejectedValueOnce(new Error("Temporary connection failure."))
      .mockResolvedValueOnce(booking);
    render(<QuoteDetailPage quoteId={quote.id} />);
    await screen.findByRole("heading", { name: "Review revision 2" });
    fireEvent.change(screen.getByLabelText("Preferred visit"), { target: { value: "2027-08-20T10:00" } });
    fireEvent.click(screen.getByRole("button", { name: /Accept ₹/ }));
    await screen.findByText("Temporary connection failure.");
    fireEvent.click(screen.getByRole("button", { name: /Accept ₹/ }));

    await waitFor(() => expect(acceptQuoteRequest).toHaveBeenCalledTimes(2));
    const firstKey = vi.mocked(acceptQuoteRequest).mock.calls[0]?.[1].idempotencyKey;
    const secondKey = vi.mocked(acceptQuoteRequest).mock.calls[1]?.[1].idempotencyKey;
    expect(secondKey).toBe(firstKey);
  });

  it("recovers an acceptance whose later payment capture failed by showing the authoritative booking", async () => {
    const accepted = { ...quote, status: "ACCEPTED" as const, serviceRequests: [{ id: booking.id, reference: booking.reference, status: "PAYMENT_PENDING" }] };
    vi.mocked(getQuoteRequest).mockResolvedValueOnce(quote).mockResolvedValueOnce(accepted);
    vi.mocked(acceptQuoteRequest).mockRejectedValueOnce(new Error("Sandbox capture failed."));
    render(<QuoteDetailPage quoteId={quote.id} />);
    await screen.findByRole("heading", { name: "Review revision 2" });
    fireEvent.change(screen.getByLabelText("Preferred visit"), { target: { value: "2027-08-20T10:00" } });
    fireEvent.click(screen.getByRole("button", { name: /Accept ₹/ }));

    expect(await screen.findByText(/quotation was accepted and a booking was created/i)).toBeVisible();
    expect(screen.getAllByRole("link", { name: /Open booking/ }).every((link) => link.getAttribute("href") === `/bookings/${booking.id}`)).toBe(true);
    expect(screen.queryByRole("button", { name: /Accept ₹/ })).not.toBeInTheDocument();
  });
});
