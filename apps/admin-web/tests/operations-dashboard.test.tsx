import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requestMock = vi.hoisted(() => vi.fn());
const authState = vi.hoisted(() => ({
  session: { accessToken: "live-admin-token" },
  can: () => true,
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => authState,
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { request: requestMock } };
});

vi.mock("@/components/dashboard/dashboard-charts", () => ({
  DashboardCharts: () => <div aria-label="Mocked live operational charts" />,
}));

import { OperationsDashboard } from "@/components/dashboard/operations-dashboard";
import { ApiError } from "@/lib/api";

const liveDashboard = {
  timezone: "Asia/Kolkata",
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
  activeEmployees: 2,
  thirdPartyWorkers: 1,
  servicesByCategory: [
    { categoryId: "category-cleaning", categoryName: "Home Cleaning", serviceCount: 1 },
    { categoryId: "category-plumbing", categoryName: "Plumbing", serviceCount: 1 },
  ],
  bookingTrend: ["00:00", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00"].map(
    (hour) => ({ hour, bookings: 0 }),
  ),
  pipeline: [
    { key: "awaiting", label: "Awaiting assignment", count: 0, color: "#F87909" },
    { key: "assigned", label: "Assigned", count: 0, color: "#0153D6" },
    { key: "traveling", label: "En route / arrived", count: 0, color: "#7C3AED" },
    { key: "progress", label: "Work in progress", count: 0, color: "#0E7490" },
    { key: "completed", label: "Completed today", count: 0, color: "#059669" },
  ],
  activity: [],
  unassigned: [],
};

describe("operations dashboard request lifecycle", () => {
  beforeEach(() => requestMock.mockReset());

  it("does not let StrictMode aborts overwrite a successful live response", async () => {
    let call = 0;
    requestMock.mockImplementation((_path: string, options: { signal?: AbortSignal }) => {
      call += 1;
      if (call > 1) return Promise.resolve(liveDashboard);
      return new Promise((_resolve, reject) => {
        options.signal?.addEventListener("abort", () => reject(new ApiError("aborted", 0, "NETWORK_ERROR")));
      });
    });

    render(
      <StrictMode>
        <OperationsDashboard />
      </StrictMode>,
    );

    await screen.findByText("Live API");
    await waitFor(() => expect(requestMock).toHaveBeenCalledTimes(2));
    expect(screen.getByText("Operations at a glance")).toBeInTheDocument();
    expect(screen.getByLabelText("Seven live operational KPIs")).toBeInTheDocument();
    expect(screen.getByText("2 active professional records")).toBeInTheDocument();
    expect(screen.queryByText(/development preview/i)).not.toBeInTheDocument();
  });

  it("shows an unavailable state for invalid live data without substituting preview counters", async () => {
    requestMock.mockResolvedValue({ timezone: "Asia/Kolkata", todaysBookings: 46 });

    render(<OperationsDashboard />);

    expect(await screen.findByText("Live dashboard unavailable")).toBeInTheDocument();
    expect(screen.getByText("The live dashboard field pendingAssignment is invalid.")).toBeInTheDocument();
    expect(screen.getByText("API unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/development preview/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Seven live operational KPIs")).not.toBeInTheDocument();
  });
});
