export type DashboardMetricKey =
  | "unassigned"
  | "quotes"
  | "active"
  | "today"
  | "completed"
  | "outstanding"
  | "workforce";

export interface DashboardMetric {
  key: DashboardMetricKey;
  label: string;
  value: number;
  unit: "count" | "paise";
  note: string;
  tone: "attention" | "brand" | "positive" | "neutral";
}

export interface DashboardBookingTrendPoint {
  hour: string;
  bookings: number;
}

export interface DashboardPipelinePoint {
  key: "awaiting" | "assigned" | "traveling" | "progress" | "completed";
  label: string;
  count: number;
  color: string;
}

export interface DashboardServiceInventoryPoint {
  categoryId: string;
  categoryName: string;
  serviceCount: number;
}

export interface DashboardActivityEvent {
  id: string;
  time: string;
  title: string;
  detail: string;
  tone: "blue" | "orange" | "green" | "slate";
}

export interface DashboardUnassignedBooking {
  id: string;
  reference: string;
  service: string;
  locality: string;
  slot: string;
  age: string;
  priority: "High" | "Standard";
}

export interface DashboardOperatingContext {
  capturedRevenuePaise: number;
  cancellationsUpdatedToday: number;
  paymentAttemptsOpen: number;
  thirdPartyWorkers: number;
  activeServiceCount: number;
  activeCategoryCount: number;
  urgentUnassigned: number;
}

export interface DashboardViewModel {
  timezone: "Asia/Kolkata";
  metrics: DashboardMetric[];
  bookingTrend: DashboardBookingTrendPoint[];
  pipeline: DashboardPipelinePoint[];
  servicesByCategory: DashboardServiceInventoryPoint[];
  activity: DashboardActivityEvent[];
  unassigned: DashboardUnassignedBooking[];
  context: DashboardOperatingContext;
}
