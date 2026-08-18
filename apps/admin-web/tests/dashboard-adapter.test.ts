import { describe, expect, it } from "vitest";
import { adaptDashboardPayload } from "@/lib/dashboard-adapter";

const liveDashboardPayload = {
  timezone: "Asia/Kolkata",
  todaysBookings: 3,
  pendingAssignment: 2,
  urgentUnassigned: 1,
  assigned: 1,
  traveling: 2,
  inProgress: 1,
  completedToday: 1,
  paymentPending: 2,
  quoteRequestsPending: 4,
  cancellations: 1,
  revenuePaise: 900_000,
  outstandingPaise: 384_550,
  activeEmployees: 12,
  thirdPartyWorkers: 3,
  servicesByCategory: [
    { categoryId: "cat-1", categoryName: "Cleaning", serviceCount: 4 },
    { categoryId: "cat-2", categoryName: "Plumbing", serviceCount: 2 },
  ],
  bookingTrend: [
    { hour: "00:00", bookings: 0 },
    { hour: "03:00", bookings: 0 },
    { hour: "06:00", bookings: 1 },
    { hour: "09:00", bookings: 2 },
    { hour: "12:00", bookings: 0 },
    { hour: "15:00", bookings: 0 },
    { hour: "18:00", bookings: 0 },
    { hour: "21:00", bookings: 0 },
  ],
  pipeline: [
    { key: "awaiting", label: "Awaiting assignment", count: 2, color: "#F87909" },
    { key: "assigned", label: "Assigned", count: 1, color: "#0153D6" },
    { key: "traveling", label: "En route / arrived", count: 2, color: "#7C3AED" },
    { key: "progress", label: "Work in progress", count: 1, color: "#0E7490" },
    { key: "completed", label: "Completed today", count: 1, color: "#059669" },
  ],
  activity: [
    {
      id: "history-1",
      time: "14:38",
      title: "Booking Arrived",
      detail: "WHYX-SR-1 · AC service · Vijayanagar",
      tone: "blue",
    },
  ],
  unassigned: [
    {
      id: "booking-1",
      reference: "WHYX-SR-1",
      service: "AC service",
      locality: "Vijayanagar",
      slot: "13 Aug · 15:00–17:00",
      age: "24 min",
      priority: "High",
    },
  ],
};

describe("live admin dashboard adapter", () => {
  it("maps every visible dashboard section from the current live read-model shape", () => {
    const result = adaptDashboardPayload(liveDashboardPayload);

    expect(result.metrics).toEqual([
      expect.objectContaining({ key: "unassigned", value: 2, unit: "count", note: "1 due within two hours or overdue" }),
      expect.objectContaining({ key: "quotes", value: 4, unit: "count" }),
      expect.objectContaining({ key: "active", value: 3, unit: "count" }),
      expect.objectContaining({ key: "today", value: 3, unit: "count" }),
      expect.objectContaining({ key: "completed", value: 1, unit: "count" }),
      expect.objectContaining({ key: "outstanding", value: 384_550, unit: "paise" }),
      expect.objectContaining({ key: "workforce", value: 12, unit: "count" }),
    ]);
    expect(result.bookingTrend).toHaveLength(8);
    expect(result.pipeline.map((stage) => stage.key)).toEqual(["awaiting", "assigned", "traveling", "progress", "completed"]);
    expect(result.servicesByCategory).toHaveLength(2);
    expect(result.activity[0]).toMatchObject({ id: "history-1", tone: "blue" });
    expect(result.unassigned[0]).toMatchObject({ id: "booking-1", priority: "High" });
    expect(result.context).toEqual({
      capturedRevenuePaise: 900_000,
      cancellationsUpdatedToday: 1,
      paymentAttemptsOpen: 2,
      thirdPartyWorkers: 3,
      activeServiceCount: 6,
      activeCategoryCount: 2,
      urgentUnassigned: 1,
    });
  });

  it("accepts an honest all-zero operational state", () => {
    const zero = adaptDashboardPayload({
      ...liveDashboardPayload,
      todaysBookings: 0,
      pendingAssignment: 0,
      urgentUnassigned: 0,
      assigned: 0,
      traveling: 0,
      inProgress: 0,
      completedToday: 0,
      paymentPending: 0,
      quoteRequestsPending: 0,
      cancellations: 0,
      revenuePaise: 0,
      outstandingPaise: 0,
      bookingTrend: liveDashboardPayload.bookingTrend.map((point) => ({ ...point, bookings: 0 })),
      pipeline: liveDashboardPayload.pipeline.map((stage) => ({ ...stage, count: 0 })),
      activity: [],
      unassigned: [],
    });

    expect(zero.metrics.find((metric) => metric.key === "unassigned")).toMatchObject({ value: 0, tone: "positive" });
    expect(zero.context.capturedRevenuePaise).toBe(0);
  });

  it("rejects incomplete, inconsistent or malformed live responses", () => {
    expect(() => adaptDashboardPayload({ ...liveDashboardPayload, revenuePaise: undefined })).toThrowError(
      expect.objectContaining({ status: 502, code: "INVALID_DASHBOARD_RESPONSE" }),
    );
    expect(() => adaptDashboardPayload({ ...liveDashboardPayload, todaysBookings: 99 })).toThrowError(
      expect.objectContaining({ status: 502, code: "INVALID_DASHBOARD_RESPONSE" }),
    );
    expect(() => adaptDashboardPayload({
      ...liveDashboardPayload,
      pipeline: liveDashboardPayload.pipeline.map((stage, index) => index === 0 ? { ...stage, count: 99 } : stage),
    })).toThrowError(expect.objectContaining({ status: 502, code: "INVALID_DASHBOARD_RESPONSE" }));
    expect(() => adaptDashboardPayload({
      ...liveDashboardPayload,
      servicesByCategory: [...liveDashboardPayload.servicesByCategory, liveDashboardPayload.servicesByCategory[0]],
    })).toThrowError(expect.objectContaining({ status: 502, code: "INVALID_DASHBOARD_RESPONSE" }));
  });
});
