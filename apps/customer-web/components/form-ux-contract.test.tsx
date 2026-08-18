import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckoutPage } from "@/components/checkout/checkout-page";
import { HomeHero } from "@/components/home/home-hero";
import { QuoteRequestForm } from "@/components/services/quote-request-form";
import { SearchBrowser } from "@/components/services/search-browser";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), openDialog: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/components/location/location-provider", () => ({
  useLocation: () => ({
    location: { label: "Kuvempunagar", city: "Mysuru", state: "Karnataka", pincode: "570023", serviceable: true, source: "manual" },
    openDialog: mocks.openDialog,
  }),
}));
vi.mock("@/components/services/catalogue-provider", () => ({
  useCatalogue: () => ({ services: [], loading: false, error: "", refetch: vi.fn() }),
}));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ profile: { id: "customer-1", name: "Ananya Rao", mobile: "9876543210" } }),
}));
vi.mock("@/components/cart/cart-provider", () => ({
  useCart: () => ({
    hydrated: true,
    subtotalPaise: 29900,
    clearCart: vi.fn(),
    items: [{ id: "line-1", serviceId: "service-1", serviceSlug: "plumber-visit", serviceName: "Plumber Visit", image: "/plumbing.webp", quantity: 1, unitPricePaise: 29900, addons: [] }],
  }),
}));
vi.mock("@/lib/api", () => ({
  submitQuoteRequest: vi.fn(),
  checkServiceability: vi.fn(),
  createBooking: vi.fn(),
}));

const formSources = [
  "components/account/address-manager.tsx",
  "components/auth/otp-login.tsx",
  "components/booking/booking-review.tsx",
  "components/checkout/checkout-page.tsx",
  "components/checkout/payment-step.tsx",
  "components/home/home-hero.tsx",
  "components/location/google-places-input.tsx",
  "components/location/startup-location-dialog.tsx",
  "components/quotes/quote-detail-page.tsx",
  "components/services/quote-request-form.tsx",
  "components/services/search-browser.tsx",
  "components/services/service-detail.tsx",
];

describe("customer form UX contract", () => {
  it("keeps text-like controls labelled with realistic examples while excluding native non-text controls", () => {
    const missing: string[] = [];
    const excludedTypes = new Set(["checkbox", "date", "datetime-local", "file", "hidden", "radio"]);

    for (const relativePath of formSources) {
      const source = readFileSync(join(process.cwd(), relativePath), "utf8");
      for (const input of source.match(/<input\b[\s\S]*?\/>/g) ?? []) {
        if (input.includes("{...props}")) continue;
        const type = input.match(/\btype="([^"]+)"/)?.[1] ?? "text";
        if (!excludedTypes.has(type) && !/\bplaceholder=/.test(input)) missing.push(`${relativePath}: ${input.slice(0, 90)}`);
      }
      for (const textarea of source.match(/<textarea\b[\s\S]*?\/>/g) ?? []) {
        if (!/\bplaceholder=/.test(textarea)) missing.push(`${relativePath}: ${textarea.slice(0, 90)}`);
      }
    }

    expect(missing).toEqual([]);
  });

  it("uses brand-blue focus treatment instead of the orange browser outline", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    const focusRule = css.match(/:focus-visible\s*\{[^}]+\}/)?.[0] ?? "";
    expect(focusRule).toContain("rgba(1, 83, 214, 0.55)");
    expect(focusRule).not.toContain("248, 121, 9");
    expect(css).toContain("focus:ring-brand/15");
  });

  it("gives homepage and catalogue search fields realistic examples and visible blue focus shells", () => {
    const { unmount } = render(<HomeHero />);
    const homeSearch = screen.getByRole("searchbox", { name: "Search home services" });
    expect(homeSearch).toHaveAttribute("placeholder", "Try “leaking tap” or “deep clean”");
    expect(homeSearch).toHaveClass("focus-visible:outline-none");
    expect(homeSearch.closest("form")).toHaveClass("border-transparent", "focus-within:border-brand", "focus-within:ring-4", "focus-within:ring-brand/25");
    unmount();

    render(<SearchBrowser />);
    const catalogueSearch = screen.getByRole("searchbox", { name: "Search services" });
    expect(catalogueSearch).toHaveAttribute("placeholder", "Try “washing machine repair”");
    expect(catalogueSearch.parentElement?.parentElement).toHaveClass("border-[#C8D5E7]", "focus-within:border-brand", "focus-within:ring-4", "focus-within:ring-brand/20");
  });

  it("renders visible labels and realistic address examples in quote and checkout forms", () => {
    const { unmount } = render(<QuoteRequestForm serviceId="service-1" serviceSlug="furniture-repairs" serviceName="Furniture Repairs" available />);
    expect(screen.getByLabelText("Recipient name")).toHaveAttribute("placeholder", "e.g. Ananya Rao");
    expect(screen.getByLabelText("Mobile number")).toHaveAttribute("placeholder", "e.g. 98765 43210");
    expect(screen.getByLabelText("House / building")).toHaveAttribute("placeholder", "e.g. Flat 2B, Lakshmi Nilaya");
    expect(screen.getByLabelText("Street / locality")).toHaveAttribute("placeholder", "e.g. 6th Main, Kuvempunagar");
    unmount();

    render(<CheckoutPage />);
    expect(screen.getByLabelText("Recipient name *")).toHaveAttribute("placeholder", "e.g. Ananya Rao");
    expect(screen.getByLabelText("Landmark")).toHaveAttribute("placeholder", "e.g. Near Kuvempu Park");
    expect(screen.getByLabelText("Pincode *")).toHaveAttribute("placeholder", "e.g. 570023");
  });
});
