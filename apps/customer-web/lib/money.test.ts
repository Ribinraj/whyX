import { describe, expect, it } from "vitest";
import { formatMoney, getCartLineTotal, getCartSubtotal } from "@/lib/money";

describe("money helpers", () => {
  it("keeps cart arithmetic in integer paise", () => {
    const addons = [{ unitPricePaise: 14900, quantity: 2 }];
    expect(getCartLineTotal(29900, 2, addons)).toBe(89600);
    expect(getCartSubtotal([{ unitPricePaise: 29900, quantity: 2, addons }])).toBe(89600);
  });

  it("formats paise as Indian rupees", () => {
    expect(formatMoney(249900)).toContain("2,499");
  });
});
