import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CartPage } from "@/components/cart/cart-page";

const mocks = vi.hoisted(() => ({
  updateQuantity: vi.fn(),
  removeItem: vi.fn(),
}));

vi.mock("@/components/cart/cart-provider", () => ({
  useCart: () => ({
    hydrated: true,
    subtotalPaise: 74900,
    items: [{
      id: "line-1",
      serviceId: "service-1",
      serviceSlug: "plumber-visit",
      serviceName: "Plumber Visit",
      image: "/images/services/plumbing.webp",
      variantId: "variant-1",
      variantName: "Tap or visible leak",
      quantity: 2,
      unitPricePaise: 29900,
      addons: [{ addonId: "addon-1", name: "Drain cleaning", quantity: 1, unitPricePaise: 15100 }],
    }],
    updateQuantity: mocks.updateQuantity,
    removeItem: mocks.removeItem,
  }),
}));

vi.mock("@/components/ui/service-image", () => ({
  ServiceImage: ({ alt, className }: { alt: string; className: string }) => <div aria-label={alt} data-testid="cart-service-image" data-class={className} />,
}));

describe("CartPage density", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uses a compact responsive item/summary grid with a prominent checkout CTA", () => {
    render(<CartPage />);

    expect(screen.getByTestId("cart-layout")).toHaveClass("md:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]");
    expect(screen.getByRole("heading", { name: "Selected work" })).toBeVisible();
    expect(screen.getByText("1 line")).toBeVisible();
    expect(screen.getByTestId("cart-service-image")).toHaveAttribute("data-class", expect.stringContaining("h-16"));
    expect(screen.getByRole("complementary", { name: "Price summary" })).toHaveClass("md:sticky");
    expect(screen.getByTestId("cart-checkout-cta")).toHaveAttribute("href", "/checkout");
    expect(screen.getByTestId("cart-checkout-cta")).toHaveClass("w-full");
  });

  it("keeps quantity and removal actions accessible inside the dense line item", async () => {
    const user = userEvent.setup();
    render(<CartPage />);

    await user.click(screen.getByRole("button", { name: "Increase Plumber Visit quantity" }));
    expect(mocks.updateQuantity).toHaveBeenCalledWith("line-1", 3);
    await user.click(screen.getByRole("button", { name: "Remove Plumber Visit" }));
    expect(mocks.removeItem).toHaveBeenCalledWith("line-1");
  });
});
