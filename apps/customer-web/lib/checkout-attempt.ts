import type { CheckoutPayload } from "@/lib/api";

export type CheckoutSnapshot = Omit<CheckoutPayload, "idempotencyKey">;

function clean(value: string | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

function hash(value: string): string {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second ^ code, 0x85ebca6b);
  }
  return `v1-${(first >>> 0).toString(16).padStart(8, "0")}${(second >>> 0).toString(16).padStart(8, "0")}-${value.length}`;
}

function canonicalItems(items: CheckoutSnapshot["items"]) {
  return items
    .map((item) => ({
      serviceId: item.serviceId,
      serviceSlug: item.serviceSlug,
      variantId: item.variantId ?? "",
      quantity: item.quantity,
      addonIds: item.addonIds
        .map((addon) => ({ addonId: addon.addonId, quantity: addon.quantity }))
        .sort((left, right) => left.addonId.localeCompare(right.addonId) || left.quantity - right.quantity),
    }))
    .sort((left, right) => left.serviceId.localeCompare(right.serviceId)
      || left.serviceSlug.localeCompare(right.serviceSlug)
      || left.variantId.localeCompare(right.variantId)
      || left.quantity - right.quantity);
}

export function checkoutItemsFingerprint(items: CheckoutSnapshot["items"]): string {
  return hash(JSON.stringify(canonicalItems(items)));
}

export function checkoutFingerprint(input: CheckoutSnapshot): string {
  return hash(JSON.stringify({
    address: {
      label: clean(input.address.label),
      recipientName: clean(input.address.recipientName),
      mobile: input.address.mobile.replace(/\D/g, ""),
      house: clean(input.address.house),
      street: clean(input.address.street),
      landmark: clean(input.address.landmark),
      city: clean(input.address.city),
      state: clean(input.address.state),
      pincode: input.address.pincode.trim(),
    },
    scheduledDate: input.scheduledDate,
    timeSlot: input.timeSlot,
    paymentMethod: input.paymentMethod,
    items: canonicalItems(input.items),
  }));
}
