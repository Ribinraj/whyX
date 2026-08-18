import { describe, expect, it } from "vitest";
import {
  bookingNextStatusOptions,
  normalizeBooking,
  normalizeCategory,
  normalizeServiceability,
  payloads,
  queries,
  type FormValues,
} from "@/lib/resource-adapters";
import type { TableQuery } from "@/lib/types";

function tableQuery(filters: Record<string, string> = {}): TableQuery {
  return {
    page: 1,
    pageSize: 10,
    search: "",
    sortBy: "amount",
    sortDirection: "desc",
    filters,
  };
}

describe("strict admin resource adapters", () => {
  it("normalizes nested catalogue counts without losing the authoritative id", () => {
    expect(
      normalizeCategory({
        id: "cat-1",
        name: "Plumbing",
        active: false,
        _count: { services: 4, serviceability: 12 },
        updatedAt: "2026-08-13T10:00:00.000Z",
      }),
    ).toMatchObject({ id: "cat-1", services: 4, pincodes: 12, status: "INACTIVE" });
  });

  it("transports service money as integer paise and category identity as an id", () => {
    const values: FormValues = {
      name: "Tap repair",
      code: "tap_repair",
      categoryId: "cat-plumbing",
      pricingType: "FIXED",
      basePrice: 499.5,
      durationMinutes: 45,
      shortDescription: "Repair a leaking tap",
      warranty: "30 days",
      status: "ACTIVE",
    };
    expect(payloads.service(values, true)).toEqual({
      name: "Tap repair",
      slug: "tap-repair",
      code: "TAP_REPAIR",
      categoryId: "cat-plumbing",
      pricingType: "FIXED",
      basePricePaise: 49950,
      estimatedDurationMinutes: 45,
      shortDescription: "Repair a leaking tap",
      warrantyText: "30 days",
      active: true,
    });
  });

  it("uses employee ids for assignment and constructs quotation lines in paise", () => {
    expect(payloads.assignment({ employeeId: "emp-42", reason: "Closest qualified professional" })).toEqual({
      employeeId: "emp-42",
      reason: "Closest qualified professional",
    });
    expect(
      payloads.quotation({
        lineDescription: "Repair frame",
        quantity: 2,
        unitPrice: 1200,
        taxRatePercent: 18,
        discount: 100,
        terms: "Thirty-day workmanship warranty",
        validUntil: "2026-08-20",
      }),
    ).toMatchObject({
      items: [{ description: "Repair frame", quantity: 2, unitPricePaise: 120000, taxRateBps: 1800 }],
      discountPaise: 10000,
      validUntil: "2026-08-20",
    });
  });

  it("maps only supported booking filters and safe sort fields to the API", () => {
    const result = queries.bookings(
      tableQuery({ status: "ASSIGNED", payment: "CAPTURED", assignee: "Unassigned", unsupported: "x" }),
    );
    expect(result.filters).toEqual({ status: "ASSIGNED", paymentStatus: "CAPTURED", assigned: "false" });
    expect(result.sortBy).toBe("grandTotalPaise");
  });

  it("keeps pincode mappings as ids while exposing useful counts", () => {
    expect(
      normalizeServiceability({
        id: "pin-1",
        code: "570001",
        active: true,
        city: { id: "city-1", name: "Mysuru", district: "Mysuru" },
        categories: [{ categoryId: "cat-1" }, { categoryId: "cat-2" }],
        services: [{ serviceId: "svc-1" }],
        totalCategoryCount: 5,
        totalServiceCount: 10,
      }),
    ).toMatchObject({
      pincode: "570001",
      cityId: "city-1",
      categoryIds: ["cat-1", "cat-2"],
      serviceIds: ["svc-1"],
      categories: 2,
      services: 1,
      coverage: "Limited services",
    });
  });

  it("normalizes live booking relationships and rupees for display", () => {
    expect(
      normalizeBooking({
        id: "booking-1",
        reference: "WHYX-SR-1",
        customer: { id: "customer-1", name: "Asha", mobile: "9876543210" },
        items: [{ serviceName: "Electrical inspection" }],
        assignments: [{ employee: { id: "emp-1", systemUser: { name: "Ravi" } } }],
        payments: [{ status: "CAPTURED" }],
        grandTotalPaise: 58900,
      }),
    ).toMatchObject({ customer: "Asha", service: "Electrical inspection", assignee: "Ravi", amount: 589, payment: "CAPTURED" });
  });

  it("sends only fields supported by each pricing option type", () => {
    expect(payloads.pricing({
      type: "VARIANT",
      serviceId: "service-1",
      name: "2 BHK",
      code: "two_bhk",
      amount: 699,
      durationMinutes: 60,
      taxRatePercent: 18,
      maxQuantity: 3,
      status: "ACTIVE",
    })).toEqual({
      type: "VARIANT",
      serviceId: "service-1",
      name: "2 BHK",
      code: "TWO_BHK",
      pricePaise: 69900,
      estimatedDurationMinutes: 60,
      active: true,
    });
    expect(payloads.pricing({
      type: "ADD_ON",
      serviceId: "service-1",
      name: "Balcony cleaning",
      code: "IGNORED",
      amount: 199,
      durationMinutes: 0,
      taxRatePercent: 18,
      maxQuantity: 2,
      status: "ACTIVE",
    })).toEqual({
      type: "ADD_ON",
      serviceId: "service-1",
      name: "Balcony cleaning",
      pricePaise: 19900,
      taxRateBps: 1800,
      estimatedDurationMinutes: 0,
      maximumQuantity: 2,
      active: true,
    });
  });

  it("preserves workforce coverage ids in API payloads", () => {
    expect(payloads.employee({
      name: "Ravi",
      mobile: "9876543210",
      email: "",
      employeeCode: "whyx-e-1",
      employmentType: "IN_HOUSE",
      cityId: "city-1",
      pincodeId: "pin-1",
      serviceIds: ["service-1"],
      available: true,
      status: "ACTIVE",
    })).toMatchObject({ cityId: "city-1", pincodeId: "pin-1", serviceIds: ["service-1"] });
  });

  it("offers only legal next booking transitions, including refund progression", () => {
    expect(bookingNextStatusOptions("ASSIGNED").map((option) => option.value)).toEqual([
      "EMPLOYEE_ACKNOWLEDGED",
      "AWAITING_ASSIGNMENT",
      "CANCELLED",
      "ON_HOLD",
    ]);
    expect(bookingNextStatusOptions("CANCELLED").map((option) => option.value)).toEqual(["REFUND_PENDING"]);
    expect(bookingNextStatusOptions("COMPLETED")).toEqual([]);
  });
});
