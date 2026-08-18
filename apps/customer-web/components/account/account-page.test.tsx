import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountPage } from "@/components/account/account-page";
import { useAuth } from "@/components/auth/auth-provider";
import { getBookings, getCustomerAddresses, getQuoteRequests } from "@/lib/api";

const navigation = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation }));
vi.mock("@/components/auth/auth-provider", () => ({ useAuth: vi.fn() }));
vi.mock("@/components/account/address-manager", () => ({ AddressManager: ({ addresses }: { addresses: unknown[] }) => <div>{addresses.length ? "Saved addresses" : "No saved addresses"}</div> }));
vi.mock("@/lib/api", () => ({
  getBookings: vi.fn(),
  getCustomerAddresses: vi.fn(),
  getQuoteRequests: vi.fn(),
}));

const authenticated = {
  profile: { id: "customer-1", name: "Live Customer", mobile: "9876543210", email: "live@example.com", mobileVerified: true },
  hydrated: true,
  sessionStatus: "authenticated" as const,
  revalidateSession: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
};

describe("AccountPage live records", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue(authenticated);
    vi.mocked(getCustomerAddresses).mockResolvedValue([]);
    vi.mocked(getBookings).mockResolvedValue({ data: [], source: "api" });
    vi.mocked(getQuoteRequests).mockResolvedValue([]);
  });

  it("ignores legacy local commercial records and renders honest live empty states", async () => {
    window.localStorage.setItem("whyx-local-bookings-v1", JSON.stringify([{ serviceName: "Fake browser booking" }]));
    window.localStorage.setItem("whyx-seed-quotes-v1", JSON.stringify([{ reference: "FAKE-QUOTE" }]));
    render(<AccountPage />);

    expect(await screen.findByText("No quote requests yet")).toBeInTheDocument();
    expect(screen.getByText("No saved addresses")).toBeInTheDocument();
    expect(screen.getByText("No bookings are attached to this account yet.")).toBeInTheDocument();
    expect(screen.queryByText(/Fake browser booking|FAKE-QUOTE|Central Mysuru|browser-local/i)).not.toBeInTheDocument();
    expect(getCustomerAddresses).toHaveBeenCalledOnce();
    expect(getBookings).toHaveBeenCalledOnce();
    expect(getQuoteRequests).toHaveBeenCalledOnce();
  });

  it("shows the session-expired state without requesting account records", () => {
    vi.mocked(useAuth).mockReturnValue({ ...authenticated, profile: null, sessionStatus: "expired" });
    render(<AccountPage />);
    expect(screen.getByRole("heading", { name: "Your session expired" })).toBeInTheDocument();
    expect(getCustomerAddresses).not.toHaveBeenCalled();
    expect(getBookings).not.toHaveBeenCalled();
    expect(getQuoteRequests).not.toHaveBeenCalled();
  });

  it("shows live quotation status, current paise total, and a prominent detail action", async () => {
    vi.mocked(getQuoteRequests).mockResolvedValue([{
      id: "quote-1",
      reference: "WHYX-QR-1",
      status: "QUOTED",
      createdAt: "2026-08-13T10:00:00.000Z",
      updatedAt: "2026-08-13T11:00:00.000Z",
      service: { name: "Furniture repair", slug: "furniture-repair" },
      quotations: [{
        id: "quotation-1",
        status: "SENT",
        currentRevision: { revisionNumber: 2, totalPaise: 180800, currency: "INR", validUntil: null },
      }],
      statusHistory: [],
      serviceRequests: [],
    }]);

    render(<AccountPage />);

    expect(await screen.findByText("₹1,808")).toBeVisible();
    expect(screen.getByText("Your latest quotation is ready for a decision.")).toBeVisible();
    expect(screen.getByRole("link", { name: /View quotation/ })).toHaveAttribute("href", "/quotes/quote-1");
  });

  it("does not tell the customer to reply again after their own revision request", async () => {
    vi.mocked(getQuoteRequests).mockResolvedValue([{
      id: "quote-1",
      reference: "WHYX-QR-1",
      status: "MORE_INFO_REQUIRED",
      createdAt: "2026-08-13T10:00:00.000Z",
      updatedAt: "2026-08-13T11:00:00.000Z",
      service: { name: "Furniture repair", slug: "furniture-repair" },
      quotations: [{
        id: "quotation-1",
        status: "SENT",
        currentRevision: { revisionNumber: 2, totalPaise: 180800, currency: "INR", validUntil: null },
      }],
      statusHistory: [{
        fromStatus: "QUOTED",
        toStatus: "MORE_INFO_REQUIRED",
        actorType: "CUSTOMER",
        reason: "Customer requested a quotation revision",
      }],
      serviceRequests: [],
    }]);

    render(<AccountPage />);

    expect(await screen.findByText("Your requested changes are with the quotation team.")).toBeVisible();
    expect(screen.queryByText("The quotation team needs your reply.")).not.toBeInTheDocument();
  });
});
