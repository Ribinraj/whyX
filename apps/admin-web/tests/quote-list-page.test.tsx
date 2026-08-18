import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getQuoteList = vi.hoisted(() => vi.fn());
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ session: { accessToken: "live-admin-token" }, can: () => true }),
}));
vi.mock("@/lib/quote-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/quote-api")>();
  return { ...actual, getQuoteList };
});

import { QuoteListPage } from "@/components/quotes/quote-list-page";

describe("dedicated quote list", () => {
  beforeEach(() => getQuoteList.mockReset().mockResolvedValue({
    rows: [{
      id: "quote-1",
      reference: "WHYX-QR-2026-000143",
      status: "SUBMITTED",
      createdAt: "2026-08-13T10:00:00.000Z",
      updatedAt: "2026-08-13T10:00:00.000Z",
      attachmentCount: 3,
      customer: { id: "customer-1", name: "Asha Menon", mobile: "9876543210" },
      service: { id: "service-1", name: "Furniture repair", code: "FURN_REPAIR" },
      quotations: [],
    }],
    meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
  }));

  it("renders only live queue data with a full-page detail link", async () => {
    render(<QuoteListPage />);
    const link = await screen.findByRole("link", { name: "WHYX-QR-2026-000143" });
    expect(link).toHaveAttribute("href", "/quotes/quote-1");
    expect(screen.getByText("Asha Menon")).toBeVisible();
    expect(screen.getByText("3 files")).toBeVisible();
    expect(screen.queryByText("68%")).not.toBeInTheDocument();
    expect(getQuoteList).toHaveBeenCalledWith(expect.objectContaining({ page: 1, filters: {} }), "live-admin-token", expect.any(AbortSignal));
  });
});
