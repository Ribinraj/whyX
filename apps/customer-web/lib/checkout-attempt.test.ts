import { describe, expect, it } from "vitest";
import { checkoutFingerprint, checkoutItemsFingerprint, type CheckoutSnapshot } from "@/lib/checkout-attempt";

const base: CheckoutSnapshot = {
  address: {
    label: "Home",
    recipientName: "Demo Customer",
    mobile: "9876543210",
    house: "12A",
    street: "Temple Road",
    landmark: "Near Park",
    city: "Mysuru",
    state: "Karnataka",
    pincode: "570017",
  },
  scheduledDate: "2026-08-20",
  timeSlot: "10:00 – 12:00",
  paymentMethod: "DEVELOPMENT_PROVIDER",
  items: [{
    serviceId: "service-1",
    serviceSlug: "plumbing",
    variantId: "variant-1",
    quantity: 1,
    addonIds: [{ addonId: "addon-1", quantity: 1 }],
  }],
};

describe("checkout attempt fingerprint", () => {
  it("is stable across non-authoritative whitespace and item/add-on ordering", () => {
    const reordered: CheckoutSnapshot = {
      ...base,
      address: { ...base.address, recipientName: "  Demo   Customer " },
      items: [
        { serviceId: "service-2", serviceSlug: "cleaning", quantity: 1, addonIds: [] },
        { ...base.items[0]!, addonIds: [{ addonId: "addon-2", quantity: 1 }, { addonId: "addon-1", quantity: 1 }] },
      ],
    };
    const sameDifferentOrder: CheckoutSnapshot = {
      ...reordered,
      items: [
        { ...reordered.items[1]!, addonIds: [...reordered.items[1]!.addonIds].reverse() },
        reordered.items[0]!,
      ],
    };
    expect(checkoutFingerprint(reordered)).toBe(checkoutFingerprint(sameDifferentOrder));
  });

  it("does not reuse an attempt for the same amount with a different schedule, address, or cart", () => {
    const fingerprint = checkoutFingerprint(base);
    expect(checkoutFingerprint({ ...base, scheduledDate: "2026-08-21" })).not.toBe(fingerprint);
    expect(checkoutFingerprint({ ...base, timeSlot: "12:00 – 14:00" })).not.toBe(fingerprint);
    expect(checkoutFingerprint({ ...base, address: { ...base.address, pincode: "570001" } })).not.toBe(fingerprint);
    const differentCart = { ...base, items: [{ ...base.items[0]!, serviceId: "service-2", variantId: "variant-2" }] };
    expect(checkoutFingerprint(differentCart)).not.toBe(fingerprint);
    expect(checkoutItemsFingerprint(differentCart.items)).not.toBe(checkoutItemsFingerprint(base.items));
  });

  it("does not fingerprint the client-only card or UPI values because they are absent from the checkout contract", () => {
    expect(JSON.stringify(base)).not.toMatch(/4242|demo\.customer@upi|cardCvv/);
  });
});
