import { describe, expect, it } from "vitest";
import { categories, services } from "@/lib/seed-data";

describe("resilient preview catalogue", () => {
  it("contains the five requested service categories", () => {
    expect(categories.map((category) => category.slug)).toEqual([
      "home-cleaning",
      "plumbing",
      "electrical-services",
      "furniture-repairs",
      "home-appliance-repairs"
    ]);
  });

  it("supports both fixed price and custom quote journeys", () => {
    expect(services.some((service) => service.pricingType === "FIXED")).toBe(true);
    expect(services.some((service) => service.pricingType === "CUSTOM_QUOTE")).toBe(true);
    expect(services.every((service) => service.image === `/images/services/${service.categorySlug}.webp`)).toBe(true);
    expect(services.every((service) => service.rating === 0 && service.reviewCount === 0)).toBe(true);
  });
});
