const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

export function formatMoney(paise: number): string {
  return inr.format(paise / 100);
}

export function getCartLineTotal(unitPricePaise: number, quantity: number, addons: { unitPricePaise: number; quantity: number }[]): number {
  const addonTotal = addons.reduce((sum, addon) => sum + addon.unitPricePaise * addon.quantity, 0);
  return unitPricePaise * quantity + addonTotal;
}

export function getCartSubtotal(items: { unitPricePaise: number; quantity: number; addons: { unitPricePaise: number; quantity: number }[] }[]): number {
  return items.reduce((sum, item) => sum + getCartLineTotal(item.unitPricePaise, item.quantity, item.addons), 0);
}
