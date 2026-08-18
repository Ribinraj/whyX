import { ApiError } from "@/lib/api";
import type {
  DashboardActivityEvent,
  DashboardBookingTrendPoint,
  DashboardPipelinePoint,
  DashboardServiceInventoryPoint,
  DashboardUnassignedBooking,
  DashboardViewModel,
} from "@/lib/dashboard-types";
import { isRecord } from "@/lib/utils";

const activityTones = new Set<DashboardActivityEvent["tone"]>(["blue", "orange", "green", "slate"]);
const trendHours = ["00:00", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00"] as const;
const pipelineKeys = ["awaiting", "assigned", "traveling", "progress", "completed"] as const;

function invalid(message: string): never {
  throw new ApiError(message, 502, "INVALID_DASHBOARD_RESPONSE");
}

function count(source: Record<string, unknown>, key: string): number {
  const value = source[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    invalid(`The live dashboard field ${key} is invalid.`);
  }
  return value;
}

function total(...values: number[]): number {
  const value = values.reduce((sum, item) => sum + item, 0);
  if (!Number.isSafeInteger(value)) invalid("The live dashboard totals exceed the supported range.");
  return value;
}

function text(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  if (typeof value !== "string" || !value.trim()) invalid(`The live dashboard field ${key} is invalid.`);
  return value;
}

function bookingTrend(value: unknown): DashboardBookingTrendPoint[] {
  if (!Array.isArray(value) || value.length !== trendHours.length) {
    invalid("The live booking trend must contain all eight three-hour windows.");
  }
  return value.map((entry, index) => {
    if (!isRecord(entry)) invalid("The live booking trend contains an invalid row.");
    const hour = text(entry, "hour");
    if (hour !== trendHours[index]) invalid("The live booking trend windows are invalid or out of order.");
    return { hour, bookings: count(entry, "bookings") };
  });
}

function pipeline(value: unknown): DashboardPipelinePoint[] {
  if (!Array.isArray(value) || value.length !== pipelineKeys.length) {
    invalid("The live work pipeline must contain all five operational stages.");
  }
  return value.map((entry, index) => {
    if (!isRecord(entry)) invalid("The live work pipeline contains an invalid row.");
    const key = text(entry, "key");
    if (key !== pipelineKeys[index]) invalid("The live work pipeline stages are invalid or out of order.");
    const color = text(entry, "color");
    if (!/^#[0-9a-f]{6}$/i.test(color)) invalid("The live work pipeline contains an invalid colour.");
    return {
      key: key as DashboardPipelinePoint["key"],
      label: text(entry, "label"),
      count: count(entry, "count"),
      color,
    };
  });
}

function serviceInventory(value: unknown): DashboardServiceInventoryPoint[] {
  if (!Array.isArray(value)) invalid("The live service inventory is missing.");
  const seen = new Set<string>();
  return value.map((entry) => {
    if (!isRecord(entry)) invalid("The live service inventory contains an invalid row.");
    const categoryId = text(entry, "categoryId");
    if (seen.has(categoryId)) invalid("The live service inventory contains a duplicate category.");
    seen.add(categoryId);
    return {
      categoryId,
      categoryName: text(entry, "categoryName"),
      serviceCount: count(entry, "serviceCount"),
    };
  });
}

function activity(value: unknown): DashboardActivityEvent[] {
  if (!Array.isArray(value)) invalid("The live activity rail is missing.");
  return value.map((entry) => {
    if (!isRecord(entry)) invalid("The live activity rail contains an invalid row.");
    const tone = text(entry, "tone") as DashboardActivityEvent["tone"];
    if (!activityTones.has(tone)) invalid("The live activity rail contains an invalid tone.");
    return {
      id: text(entry, "id"),
      time: text(entry, "time"),
      title: text(entry, "title"),
      detail: text(entry, "detail"),
      tone,
    };
  });
}

function unassigned(value: unknown): DashboardUnassignedBooking[] {
  if (!Array.isArray(value)) invalid("The live assignment queue is missing.");
  return value.map((entry) => {
    if (!isRecord(entry)) invalid("The live assignment queue contains an invalid row.");
    const priority = text(entry, "priority");
    if (priority !== "High" && priority !== "Standard") {
      invalid("The live assignment queue contains an invalid priority.");
    }
    return {
      id: text(entry, "id"),
      reference: text(entry, "reference"),
      service: text(entry, "service"),
      locality: text(entry, "locality"),
      slot: text(entry, "slot"),
      age: text(entry, "age"),
      priority,
    };
  });
}

export function adaptDashboardPayload(payload: unknown): DashboardViewModel {
  if (!isRecord(payload) || payload.timezone !== "Asia/Kolkata") {
    invalid("The live dashboard response is unsupported.");
  }

  const todaysBookings = count(payload, "todaysBookings");
  const pendingAssignment = count(payload, "pendingAssignment");
  const urgentUnassigned = count(payload, "urgentUnassigned");
  const assigned = count(payload, "assigned");
  const traveling = count(payload, "traveling");
  const inProgress = count(payload, "inProgress");
  const completedToday = count(payload, "completedToday");
  const paymentPending = count(payload, "paymentPending");
  const quoteRequestsPending = count(payload, "quoteRequestsPending");
  const cancellations = count(payload, "cancellations");
  const revenuePaise = count(payload, "revenuePaise");
  const outstandingPaise = count(payload, "outstandingPaise");
  const activeEmployees = count(payload, "activeEmployees");
  const thirdPartyWorkers = count(payload, "thirdPartyWorkers");
  const trend = bookingTrend(payload.bookingTrend);
  const stages = pipeline(payload.pipeline);
  const inventory = serviceInventory(payload.servicesByCategory);

  if (total(...trend.map((bucket) => bucket.bookings)) !== todaysBookings) {
    invalid("The live booking trend does not match today's booking total.");
  }
  const expectedPipeline = [pendingAssignment, assigned, traveling, inProgress, completedToday];
  if (stages.some((stage, index) => stage.count !== expectedPipeline[index])) {
    invalid("The live work pipeline does not match the operational counters.");
  }
  if (urgentUnassigned > pendingAssignment) {
    invalid("The urgent assignment count exceeds the assignment backlog.");
  }
  if (thirdPartyWorkers > activeEmployees) {
    invalid("The third-party workforce count exceeds active workforce.");
  }

  const activeVisits = total(traveling, inProgress);
  const activeServiceCount = total(...inventory.map((category) => category.serviceCount));

  return {
    timezone: "Asia/Kolkata",
    metrics: [
      {
        key: "unassigned",
        label: "Awaiting assignment",
        value: pendingAssignment,
        unit: "count",
        note: `${urgentUnassigned} due within two hours or overdue`,
        tone: pendingAssignment > 0 ? "attention" : "positive",
      },
      {
        key: "quotes",
        label: "Quote review queue",
        value: quoteRequestsPending,
        unit: "count",
        note: "Submitted, under review or awaiting more information",
        tone: quoteRequestsPending > 0 ? "attention" : "positive",
      },
      {
        key: "active",
        label: "Active service workflow",
        value: activeVisits,
        unit: "count",
        note: `${traveling} travelling or at location · ${inProgress} in the work workflow`,
        tone: activeVisits > 0 ? "brand" : "neutral",
      },
      {
        key: "today",
        label: "Booking windows today",
        value: todaysBookings,
        unit: "count",
        note: "All booking records starting today, regardless of current status",
        tone: "brand",
      },
      {
        key: "completed",
        label: "Completed today",
        value: completedToday,
        unit: "count",
        note: "Completion transitions recorded since 00:00 Asia/Kolkata",
        tone: completedToday > 0 ? "positive" : "neutral",
      },
      {
        key: "outstanding",
        label: "Outstanding booked balance",
        value: outstandingPaise,
        unit: "paise",
        note: "Across bookings outside cancellation and refund states",
        tone: outstandingPaise > 0 ? "attention" : "neutral",
      },
      {
        key: "workforce",
        label: "Active workforce records",
        value: activeEmployees,
        unit: "count",
        note: `${thirdPartyWorkers} third-party professionals`,
        tone: "neutral",
      },
    ],
    bookingTrend: trend,
    pipeline: stages,
    servicesByCategory: inventory,
    activity: activity(payload.activity),
    unassigned: unassigned(payload.unassigned),
    context: {
      capturedRevenuePaise: revenuePaise,
      cancellationsUpdatedToday: cancellations,
      paymentAttemptsOpen: paymentPending,
      thirdPartyWorkers,
      activeServiceCount,
      activeCategoryCount: inventory.length,
      urgentUnassigned,
    },
  };
}
