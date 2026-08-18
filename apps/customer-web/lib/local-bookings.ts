const LEGACY_COMMERCIAL_KEYS = ["whyx-local-bookings-v1", "whyx-seed-quotes-v1"] as const;

export function purgeLegacyCommercialRecords(): void {
  if (typeof window === "undefined") return;
  for (const key of LEGACY_COMMERCIAL_KEYS) window.localStorage.removeItem(key);
}
