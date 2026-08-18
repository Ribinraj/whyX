import { beforeEach, describe, expect, it } from "vitest";
import { purgeLegacyCommercialRecords } from "@/lib/local-bookings";

describe("legacy commercial record cleanup", () => {
  beforeEach(() => window.localStorage.clear());

  it("purges local bookings and seed quote records without touching catalogue preferences", () => {
    window.localStorage.setItem("whyx-local-bookings-v1", "fake booking");
    window.localStorage.setItem("whyx-seed-quotes-v1", "fake quote");
    window.localStorage.setItem("whyx-location-v1", "570001");
    purgeLegacyCommercialRecords();
    expect(window.localStorage.getItem("whyx-local-bookings-v1")).toBeNull();
    expect(window.localStorage.getItem("whyx-seed-quotes-v1")).toBeNull();
    expect(window.localStorage.getItem("whyx-location-v1")).toBe("570001");
  });
});
