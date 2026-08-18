import { describe, expect, it } from "vitest";
import {
  auditConfig,
  bookingConfig,
  categoryConfig,
  customerConfig,
  notificationConfig,
  paymentConfig,
  pricingConfig,
  quoteConfig,
  serviceConfig,
  serviceabilityConfig,
  userConfig,
  workforceConfig,
} from "@/lib/resource-configs";

describe("live resource configuration", () => {
  it("contains no preview rows or hard-coded resource metrics", () => {
    const configs = [
      categoryConfig,
      serviceConfig,
      pricingConfig,
      serviceabilityConfig,
      bookingConfig,
      quoteConfig,
      workforceConfig,
      customerConfig,
      paymentConfig,
      notificationConfig,
      auditConfig,
      userConfig,
    ];
    configs.forEach((config) => {
      expect("seed" in config).toBe(false);
      expect("metrics" in config).toBe(false);
    });
  });

  it("uses authoritative detail endpoints where the API exposes one", () => {
    const row = { id: "record-1" };
    expect(categoryConfig.detailPath?.(row)).toBe("/admin/categories/record-1");
    expect(serviceConfig.detailPath?.(row)).toBe("/admin/services/record-1");
    expect(workforceConfig.detailPath?.(row)).toBe("/admin/employees/record-1");
    expect(customerConfig.detailPath?.(row)).toBe("/admin/customers/record-1");
    expect(userConfig.detailPath?.(row)).toBe("/admin/system-users/record-1");
    expect(bookingConfig.detailPath?.(row)).toBe("/bookings/record-1");
    expect(paymentConfig.detailPath?.(row)).toBe("/payments/record-1");
    expect(pricingConfig.detailPath?.(row)).toBe("/admin/catalogue/pricing-options/record-1");
    expect(notificationConfig.detailPath?.(row)).toBe("/admin/notifications/record-1");
    expect(auditConfig.detailPath?.(row)).toBe("/admin/audit-logs/record-1");
  });

  it("routes create, view and edit work into full pages except serviceability", () => {
    const row = { id: "record-1" };
    expect(categoryConfig.createPagePath).toBe("/catalogue/categories/new");
    expect(categoryConfig.detailPagePath?.(row)).toBe("/catalogue/categories/record-1");
    expect(categoryConfig.editPagePath?.(row)).toBe("/catalogue/categories/record-1/edit");
    expect(pricingConfig.createPagePath).toBe("/catalogue/pricing/new");
    expect(workforceConfig.createPagePath).toBe("/workforce/new");
    expect(userConfig.createPagePath).toBe("/users/new");
    expect(customerConfig.editPagePath?.(row)).toBe("/customers/record-1/edit");
    expect(serviceabilityConfig.createPagePath).toBeUndefined();
    expect(serviceabilityConfig.editPagePath).toBeUndefined();
  });

  it("keeps high-volume tables compact by limiting visible decision columns", () => {
    [bookingConfig, workforceConfig, customerConfig, notificationConfig, auditConfig, userConfig].forEach((config) => {
      expect(config.columns.length).toBeLessThanOrEqual(6);
    });
  });

  it("filters assignment choices by live booking location and service", () => {
    const assignment = bookingConfig.actions?.find((action) => action.label === "Assign professional");
    const fields = assignment?.fieldsForRow?.({
      id: "booking-1",
      status: "AWAITING_ASSIGNMENT",
      pincode: "570001",
      serviceIds: ["service-1"],
    });
    const source = fields?.find((field) => field.key === "employeeId")?.optionSource;
    expect(source?.filters).toMatchObject({ active: "true", available: "true", pincode: "570001", serviceId: "service-1" });
  });

  it("makes variant-only and add-on-only pricing fields explicit", () => {
    const code = pricingConfig.fields?.find((field) => field.key === "code");
    const tax = pricingConfig.fields?.find((field) => field.key === "taxRatePercent");
    const type = pricingConfig.fields?.find((field) => field.key === "type");
    expect(code?.visibleWhen?.values).toEqual(["VARIANT"]);
    expect(tax?.visibleWhen?.values).toEqual(["ADD_ON"]);
    expect(type?.disabledOnEdit).toBe(true);
  });
});
