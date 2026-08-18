import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { CartProvider, useCart } from "@/components/cart/cart-provider";

function CartHarness() {
  const { items, itemCount, subtotalPaise, addItem, updateQuantity } = useCart();
  return <div><span data-testid="count">{itemCount}</span><span data-testid="subtotal">{subtotalPaise}</span><button onClick={() => addItem({ serviceId: "svc-plumbing", serviceSlug: "plumbing", serviceName: "Plumbing Repair Visit", image: "/images/services/plumbing.webp", variantId: "tap-leak", variantName: "Tap or visible leak", quantity: 1, unitPricePaise: 29900, addons: [] })}>Add plumbing</button><button disabled={!items[0]} onClick={() => items[0] && updateQuantity(items[0].id, 2)}>Set quantity two</button></div>;
}

describe("CartProvider", () => {
  beforeEach(() => window.localStorage.clear());

  it("adds and updates fixed-price cart lines", async () => {
    const user = userEvent.setup();
    render(<CartProvider><CartHarness /></CartProvider>);
    await user.click(screen.getByRole("button", { name: "Add plumbing" }));
    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("29900");
    await user.click(screen.getByRole("button", { name: "Set quantity two" }));
    expect(screen.getByTestId("count")).toHaveTextContent("2");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("59800");
  });
});
