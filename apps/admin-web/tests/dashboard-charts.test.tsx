import type { ComponentProps } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const chartOptionsMock = vi.hoisted(() => vi.fn());

vi.mock("@highcharts/react", () => ({
  Chart: ({ options, containerProps }: { options: unknown; containerProps?: ComponentProps<"div"> }) => {
    chartOptionsMock(options);
    return <div data-testid="highchart" aria-label={containerProps?.["aria-label"]} />;
  },
}));

vi.mock("@highcharts/react/modules/Accessibility", () => ({}));

import { DashboardCharts } from "@/components/dashboard/dashboard-charts";

const bookingTrend = ["00:00", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00"].map(
  (hour, index) => ({ hour, bookings: index === 3 ? 2 : index === 4 ? 1 : 0 }),
);

const pipeline = [
  { key: "awaiting" as const, label: "Awaiting assignment", count: 2, color: "#F87909" },
  { key: "assigned" as const, label: "Assigned", count: 1, color: "#0153D6" },
  { key: "traveling" as const, label: "En route / arrived", count: 1, color: "#7C3AED" },
  { key: "progress" as const, label: "Work in progress", count: 1, color: "#0E7490" },
  { key: "completed" as const, label: "Completed today", count: 1, color: "#059669" },
];

const servicesByCategory = [
  { categoryId: "cat-clean", categoryName: "Home Cleaning", serviceCount: 4 },
  { categoryId: "cat-plumb", categoryName: "Plumbing", serviceCount: 2 },
];

describe("Highcharts dashboard visualisations", () => {
  beforeEach(() => {
    chartOptionsMock.mockReset();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
  });

  it("renders three responsive, accessible, reduced-motion charts from live read-model values", () => {
    render(
      <DashboardCharts
        bookingTrend={bookingTrend}
        pipeline={pipeline}
        servicesByCategory={servicesByCategory}
      />,
    );

    expect(screen.getAllByTestId("highchart")).toHaveLength(3);
    expect(screen.getAllByText("View chart data")).toHaveLength(3);
    expect(screen.getByText("Active service inventory by category")).toBeInTheDocument();
    expect(screen.getByText(/This is catalogue inventory, not booking demand/i)).toBeInTheDocument();

    for (const [options] of chartOptionsMock.mock.calls) {
      expect(options).toMatchObject({
        chart: { animation: false, backgroundColor: "transparent" },
        credits: { enabled: false },
        accessibility: { enabled: true, keyboardNavigation: { enabled: true } },
        responsive: { rules: expect.any(Array) },
      });
      expect(options.chart.options3d).toBeUndefined();
    }
  });

  it("uses explicit zero states instead of drawing misleading empty charts", () => {
    render(
      <DashboardCharts
        bookingTrend={bookingTrend.map((point) => ({ ...point, bookings: 0 }))}
        pipeline={pipeline.map((stage) => ({ ...stage, count: 0 }))}
        servicesByCategory={[]}
      />,
    );

    expect(screen.getByText("No booking records have a scheduled start today.")).toBeInTheDocument();
    expect(screen.getByText("No bookings are in tracked active stages, and none completed today.")).toBeInTheDocument();
    expect(screen.getByText("No active catalogue services are attached to active categories.")).toBeInTheDocument();
    expect(chartOptionsMock).not.toHaveBeenCalled();
  });
});
