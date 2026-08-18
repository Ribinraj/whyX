import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { QuoteDetail } from "@/lib/quote-api";

const apiMocks = vi.hoisted(() => ({
  getQuoteDetail: vi.fn(),
  beginQuoteReview: vi.fn(),
  requestQuoteInformation: vi.fn(),
  sendQuotation: vi.fn(),
  fetchPrivateQuoteMedia: vi.fn(),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    session: { accessToken: "live-admin-token", user: { name: "Manager" } },
    can: () => true,
  }),
}));
vi.mock("@/lib/quote-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/quote-api")>();
  return { ...actual, ...apiMocks };
});

import { QuoteDetailPage } from "@/components/quotes/quote-detail-page";

const asset = {
  id: "asset-1",
  mediaType: "IMAGE",
  mimeType: "image/png",
  extension: "png",
  sizeBytes: 2048,
  createdAt: "2026-08-13T10:00:00.000Z",
  contentUrl: "/media/assets/asset-1/content",
};

const quote: QuoteDetail = {
  id: "quote-1",
  reference: "WHYX-QR-2026-000143",
  status: "UNDER_REVIEW",
  rejectionReason: null,
  createdAt: "2026-08-13T10:00:00.000Z",
  updatedAt: "2026-08-13T10:05:00.000Z",
  customer: { id: "customer-1", name: "Asha Menon", mobile: "9876543210", email: "asha@example.com", mobileVerified: true },
  pincode: { id: "pin-1", code: "570002", locality: "Gokulam" },
  addressSnapshot: { label: "Home", recipientName: "Asha Menon", mobile: "9876543210", houseBuilding: "12", street: "First Main", locality: "Gokulam", city: "Mysuru", state: "Karnataka", pincode: "570002" },
  serviceSnapshot: { name: "Furniture repair" },
  service: { id: "service-1", name: "Furniture repair", code: "FURN_REPAIR" },
  answers: [
    { id: "answer-1", fieldId: "description", value: "Broken chair leg", field: { id: "description", label: "What needs repair?", fieldKey: "repair_description", fieldType: "TEXTAREA", required: true, sortOrder: 1, options: [] }, media: [] },
    { id: "answer-2", fieldId: "photos", value: null, field: { id: "photos", label: "Damage photographs", fieldKey: "damage_photos", fieldType: "MULTIPLE_IMAGE_UPLOAD", required: true, sortOrder: 2, options: [] }, media: [asset] },
  ],
  media: [asset],
  messages: [{ id: "message-1", actorType: "SYSTEM_USER", actorId: "manager-1", actor: { id: "manager-1", name: "Priya Rao", actorType: "SYSTEM_USER" }, message: "Please show the underside.", media: [], createdAt: "2026-08-13T10:03:00.000Z" }],
  statusHistory: [{ id: "history-1", fromStatus: "SUBMITTED", toStatus: "UNDER_REVIEW", reason: "Review started", actor: { id: "manager-1", name: "Priya Rao", actorType: "SYSTEM_USER" }, createdAt: "2026-08-13T10:02:00.000Z" }],
  quotations: [],
  serviceRequests: [],
};

describe("quote detail workspace", () => {
  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:private-evidence") });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    apiMocks.getQuoteDetail.mockReset().mockResolvedValue(quote);
    apiMocks.beginQuoteReview.mockReset();
    apiMocks.requestQuoteInformation.mockReset();
    apiMocks.sendQuotation.mockReset().mockResolvedValue({ id: "quotation-1" });
    apiMocks.fetchPrivateQuoteMedia.mockReset().mockResolvedValue(new Blob(["image"], { type: "image/png" }));
  });

  it("shows the complete live brief and loads evidence through an authenticated blob", async () => {
    render(<QuoteDetailPage quoteId="quote-1" />);

    expect(await screen.findByRole("heading", { name: "Furniture repair", level: 1 })).toBeVisible();
    expect(screen.getByText("Asha Menon")).toBeVisible();
    expect(screen.getByText("Broken chair leg")).toBeVisible();
    expect(screen.getByText("First Main", { exact: false })).toBeVisible();
    expect(screen.getByText("Please show the underside.")).toBeVisible();
    expect(await screen.findByAltText("Customer evidence 1 for WHYX-QR-2026-000143")).toHaveAttribute("src", "blob:private-evidence");
    expect(apiMocks.fetchPrivateQuoteMedia).toHaveBeenCalledWith(asset, "live-admin-token", expect.any(AbortSignal));
  });

  it("reviews and sends multiple lines as integer paise before refetching", async () => {
    render(<QuoteDetailPage quoteId="quote-1" />);
    await screen.findByRole("heading", { name: "Build an itemised customer revision" });

    fireEvent.change(screen.getAllByLabelText(/Unit price \(₹\)/)[0], { target: { value: "1200.05" } });
    fireEvent.click(screen.getByRole("button", { name: "Add line" }));
    const secondLine = screen.getByRole("group", { name: "Line 2" });
    fireEvent.change(within(secondLine).getByLabelText(/Scope description/), { target: { value: "Replace hinges" } });
    fireEvent.change(within(secondLine).getByLabelText(/Quantity/), { target: { value: "2" } });
    fireEvent.change(within(secondLine).getByLabelText(/Unit price \(₹\)/), { target: { value: "350" } });
    fireEvent.change(screen.getByLabelText(/Valid until/), { target: { value: "2026-08-30" } });
    fireEvent.change(screen.getByLabelText(/Scope, exclusions and warranty/), { target: { value: "Thirty-day workmanship warranty." } });
    fireEvent.click(screen.getByRole("button", { name: "Review quotation" }));

    expect(await screen.findByRole("region", { name: "Confirm quotation" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Send quotation" }));

    await waitFor(() => expect(apiMocks.sendQuotation).toHaveBeenCalledWith(
      "quote-1",
      {
        items: [
          { description: "Furniture repair", quantity: 1, unitPricePaise: 120_005, taxRateBps: 1800 },
          { description: "Replace hinges", quantity: 2, unitPricePaise: 35_000, taxRateBps: 1800 },
        ],
        discountPaise: 0,
        terms: "Thirty-day workmanship warranty.",
        validUntil: "2026-08-30T18:29:59.999Z",
      },
      "live-admin-token",
    ));
    await waitFor(() => expect(apiMocks.getQuoteDetail).toHaveBeenCalledTimes(2));
  });
});
