"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Chart, type ChartOptions } from "@highcharts/react";
import "@highcharts/react/modules/Accessibility";
import { BarChart3 } from "lucide-react";
import { Panel } from "@/components/ui/primitives";
import type {
  DashboardBookingTrendPoint,
  DashboardPipelinePoint,
  DashboardServiceInventoryPoint,
} from "@/lib/dashboard-types";

const fontFamily = '"Helvetica Neue", Helvetica, Arial, sans-serif';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

function baseOptions(description: string, reducedMotion: boolean, height = 280): ChartOptions {
  return {
    chart: {
      animation: reducedMotion ? false : { duration: 240 },
      backgroundColor: "transparent",
      height,
      spacing: [8, 8, 8, 8],
      style: { fontFamily },
    },
    title: { text: undefined },
    subtitle: { text: undefined },
    credits: { enabled: false },
    legend: { enabled: false },
    accessibility: {
      enabled: true,
      description,
      keyboardNavigation: { enabled: true },
      point: { valueDecimals: 0 },
    },
    tooltip: {
      animation: !reducedMotion,
      backgroundColor: "#04103D",
      borderColor: "#04103D",
      borderRadius: 10,
      shadow: false,
      style: { color: "#FFFFFF", fontFamily, fontSize: "12px" },
    },
    responsive: {
      rules: [
        {
          condition: { maxWidth: 480 },
          chartOptions: {
            chart: { height: Math.max(240, height - 28), spacing: [6, 2, 6, 2] },
          },
        },
      ],
    },
  };
}

function EmptyChartState({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
      <div className="max-w-xs">
        <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-white text-slate-400 shadow-sm">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-3 text-xs font-semibold leading-5 text-slate-600">{children}</p>
      </div>
    </div>
  );
}

function ChartPanel({
  title,
  description,
  badge,
  children,
  table,
}: {
  title: string;
  description: string;
  badge: string;
  children: ReactNode;
  table: ReactNode;
}) {
  return (
    <Panel className="p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-bold tracking-[-0.02em] text-ink">{title}</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">{description}</p>
        </div>
        <span className="w-fit shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-brand-700">
          {badge}
        </span>
      </div>
      <div className="mt-4 min-h-64">{children}</div>
      <details className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <summary className="w-fit cursor-pointer rounded-md font-semibold text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
          View chart data
        </summary>
        <div className="mt-3 overflow-x-auto">{table}</div>
      </details>
    </Panel>
  );
}

function DataTable({
  caption,
  firstHeading,
  rows,
}: {
  caption: string;
  firstHeading: string;
  rows: Array<{ label: string; value: number }>;
}) {
  return (
    <table className="w-full min-w-72 text-left">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-slate-200 text-[10px] uppercase tracking-[0.08em] text-slate-500">
          <th className="py-2 pr-4 font-bold">{firstHeading}</th>
          <th className="py-2 text-right font-bold">Count</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row" className="py-2 pr-4 font-semibold text-slate-700">{row.label}</th>
            <td className="py-2 text-right tabular font-bold text-ink">{row.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DemandChart({ data, reducedMotion }: { data: DashboardBookingTrendPoint[]; reducedMotion: boolean }) {
  const description = "Booking records with a scheduled start today, grouped by three-hour window in Asia/Kolkata.";
  const options = useMemo<ChartOptions>(() => ({
    ...baseOptions(description, reducedMotion),
    chart: { ...baseOptions(description, reducedMotion).chart, type: "areaspline" },
    xAxis: {
      categories: data.map((point) => point.hour),
      lineColor: "#CBD5E1",
      tickColor: "#CBD5E1",
      labels: { style: { color: "#64748B", fontFamily, fontSize: "10px" } },
      accessibility: { description: "Three-hour arrival window, Asia/Kolkata" },
    },
    yAxis: {
      allowDecimals: false,
      min: 0,
      title: { text: "Bookings", style: { color: "#64748B", fontFamily, fontSize: "10px" } },
      gridLineColor: "#E2E8F0",
      gridLineDashStyle: "Dash",
      labels: { style: { color: "#64748B", fontFamily, fontSize: "10px" } },
    },
    plotOptions: {
      series: {
        animation: reducedMotion ? false : { duration: 240 },
        marker: { enabled: true, radius: 4, fillColor: "#FFFFFF", lineColor: "#0153D6", lineWidth: 2 },
        states: { inactive: { opacity: 1 } },
      },
      areaspline: { fillColor: "rgba(1, 83, 214, 0.10)", lineWidth: 3 },
    },
    tooltip: { ...baseOptions(description, reducedMotion).tooltip, pointFormat: "<b>{point.y}</b> bookings" },
    series: [{ type: "areaspline", name: "Scheduled bookings", color: "#0153D6", data: data.map((point) => point.bookings) }],
  }), [data, reducedMotion]);

  return <Chart options={options} containerProps={{ style: { width: "100%" }, "aria-label": description }} />;
}

function PipelineChart({ data, reducedMotion }: { data: DashboardPipelinePoint[]; reducedMotion: boolean }) {
  const description = "Current booking counts across active workflow stages, with completions counted for today only.";
  const options = useMemo<ChartOptions>(() => ({
    ...baseOptions(description, reducedMotion, 300),
    chart: { ...baseOptions(description, reducedMotion, 300).chart, type: "bar" },
    xAxis: {
      type: "category",
      lineColor: "#CBD5E1",
      labels: { style: { color: "#475569", fontFamily, fontSize: "10px" } },
      accessibility: { description: "Booking workflow stage" },
    },
    yAxis: {
      allowDecimals: false,
      min: 0,
      title: { text: "Bookings", style: { color: "#64748B", fontFamily, fontSize: "10px" } },
      gridLineColor: "#E2E8F0",
      labels: { style: { color: "#64748B", fontFamily, fontSize: "10px" } },
    },
    plotOptions: {
      bar: { borderRadius: 5, borderWidth: 0, maxPointWidth: 24 },
      series: {
        animation: reducedMotion ? false : { duration: 240 },
        dataLabels: { enabled: true, style: { color: "#04103D", fontFamily, fontSize: "10px", textOutline: "none" } },
      },
    },
    tooltip: { ...baseOptions(description, reducedMotion, 300).tooltip, pointFormat: "<b>{point.y}</b> bookings" },
    series: [{
      type: "bar",
      name: "Bookings",
      data: data.map((stage) => ({ name: stage.label, y: stage.count, color: stage.color })),
    }],
  }), [data, reducedMotion]);

  return <Chart options={options} containerProps={{ style: { width: "100%" }, "aria-label": description }} />;
}

function InventoryChart({ data, reducedMotion }: { data: DashboardServiceInventoryPoint[]; reducedMotion: boolean }) {
  const description = "Active catalogue service records grouped by active service category. This is inventory, not customer demand.";
  const sorted = useMemo(
    () => [...data].sort((left, right) => right.serviceCount - left.serviceCount || left.categoryName.localeCompare(right.categoryName)),
    [data],
  );
  const chartHeight = Math.max(280, sorted.length * 48 + 90);
  const options = useMemo<ChartOptions>(() => ({
    ...baseOptions(description, reducedMotion, chartHeight),
    chart: { ...baseOptions(description, reducedMotion, chartHeight).chart, type: "bar" },
    xAxis: {
      type: "category",
      lineColor: "#CBD5E1",
      labels: { style: { color: "#334155", fontFamily, fontSize: "11px" } },
      accessibility: { description: "Active service category" },
    },
    yAxis: {
      allowDecimals: false,
      min: 0,
      title: { text: "Active services", style: { color: "#64748B", fontFamily, fontSize: "10px" } },
      gridLineColor: "#E2E8F0",
      labels: { style: { color: "#64748B", fontFamily, fontSize: "10px" } },
    },
    plotOptions: {
      bar: { borderRadius: 6, borderWidth: 0, color: "#0153D6", maxPointWidth: 26 },
      series: {
        animation: reducedMotion ? false : { duration: 240 },
        dataLabels: { enabled: true, style: { color: "#04103D", fontFamily, fontSize: "10px", textOutline: "none" } },
      },
    },
    tooltip: { ...baseOptions(description, reducedMotion, chartHeight).tooltip, pointFormat: "<b>{point.y}</b> active services" },
    series: [{
      type: "bar",
      name: "Active services",
      color: "#0153D6",
      data: sorted.map((category) => ({ name: category.categoryName, y: category.serviceCount })),
    }],
  }), [chartHeight, reducedMotion, sorted]);

  return <Chart options={options} containerProps={{ style: { width: "100%" }, "aria-label": description }} />;
}

export function DashboardCharts({
  bookingTrend,
  pipeline,
  servicesByCategory,
}: {
  bookingTrend: DashboardBookingTrendPoint[];
  pipeline: DashboardPipelinePoint[];
  servicesByCategory: DashboardServiceInventoryPoint[];
}) {
  const reducedMotion = useReducedMotion();
  const demandTotal = bookingTrend.reduce((sum, point) => sum + point.bookings, 0);
  const pipelineTotal = pipeline.reduce((sum, point) => sum + point.count, 0);
  const inventoryTotal = servicesByCategory.reduce((sum, point) => sum + point.serviceCount, 0);

  return (
    <section className="space-y-4" aria-label="Live operational charts">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(20rem,0.85fr)]">
        <ChartPanel
          title="Booking demand by three-hour window"
          description="All booking records starting today, grouped in Asia/Kolkata regardless of current status."
          badge={`${demandTotal} scheduled`}
          table={<DataTable caption="Today's scheduled bookings by three-hour window" firstHeading="Window" rows={bookingTrend.map((point) => ({ label: point.hour, value: point.bookings }))} />}
        >
          {demandTotal > 0 ? (
            <DemandChart data={bookingTrend} reducedMotion={reducedMotion} />
          ) : (
            <EmptyChartState>No booking records have a scheduled start today.</EmptyChartState>
          )}
        </ChartPanel>

        <ChartPanel
          title="Operational pipeline"
          description="Active-stage counts are current; completed counts cover today only."
          badge={`${pipelineTotal} tracked`}
          table={<DataTable caption="Bookings by operational stage" firstHeading="Stage" rows={pipeline.map((stage) => ({ label: stage.label, value: stage.count }))} />}
        >
          {pipelineTotal > 0 ? (
            <PipelineChart data={pipeline} reducedMotion={reducedMotion} />
          ) : (
            <EmptyChartState>No bookings are in tracked active stages, and none completed today.</EmptyChartState>
          )}
        </ChartPanel>
      </div>

      <ChartPanel
        title="Active service inventory by category"
        description="Active catalogue services attached to each active category. This is catalogue inventory, not booking demand."
        badge={`${inventoryTotal} services`}
        table={<DataTable caption="Active catalogue services by category" firstHeading="Category" rows={servicesByCategory.map((category) => ({ label: category.categoryName, value: category.serviceCount }))} />}
      >
        {inventoryTotal > 0 ? (
          <InventoryChart data={servicesByCategory} reducedMotion={reducedMotion} />
        ) : (
          <EmptyChartState>No active catalogue services are attached to active categories.</EmptyChartState>
        )}
      </ChartPanel>
    </section>
  );
}
