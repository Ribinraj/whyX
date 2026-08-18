"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  BadgeIndianRupee,
  CalendarDays,
  CheckCheck,
  CircleAlert,
  ClipboardClock,
  CreditCard,
  Layers3,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Route,
  TimerReset,
  UserRoundCheck,
  UsersRound,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button, PageHeading, Panel, SourcePill, StatusBadge } from "@/components/ui/primitives";
import { api, ApiError } from "@/lib/api";
import { adaptDashboardPayload } from "@/lib/dashboard-adapter";
import type { DashboardMetric, DashboardViewModel } from "@/lib/dashboard-types";
import type { DataSource } from "@/lib/types";
import { cn, formatINR } from "@/lib/utils";

const DashboardCharts = dynamic(
  () => import("@/components/dashboard/dashboard-charts").then((module) => module.DashboardCharts),
  { ssr: false, loading: () => <DashboardChartsLoading /> },
);

const metricIcons: Record<DashboardMetric["key"], LucideIcon> = {
  unassigned: ClipboardClock,
  quotes: MessageSquareText,
  active: Wrench,
  today: CalendarDays,
  completed: CheckCheck,
  outstanding: BadgeIndianRupee,
  workforce: UsersRound,
};

const metricTone = {
  attention: {
    icon: "bg-orange-50 text-orange-700",
    pill: "bg-orange-50 text-orange-800",
    label: "Needs attention",
  },
  brand: {
    icon: "bg-brand-50 text-brand-600",
    pill: "bg-brand-50 text-brand-700",
    label: "Current",
  },
  positive: {
    icon: "bg-emerald-50 text-emerald-700",
    pill: "bg-emerald-50 text-emerald-700",
    label: "Clear",
  },
  neutral: {
    icon: "bg-slate-100 text-slate-600",
    pill: "bg-slate-100 text-slate-600",
    label: "Current",
  },
} as const;

function DashboardChartsLoading() {
  return (
    <section className="space-y-4" aria-label="Loading live operational charts" role="status">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(20rem,0.85fr)]">
        {["demand", "pipeline"].map((key) => (
          <Panel key={key} className="min-h-[25rem] animate-pulse p-6">
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-64 max-w-full rounded bg-slate-100" />
            <div className="mt-8 h-64 rounded-2xl bg-slate-100" />
          </Panel>
        ))}
      </div>
      <Panel className="min-h-[25rem] animate-pulse p-6">
        <div className="h-4 w-56 rounded bg-slate-200" />
        <div className="mt-3 h-3 w-72 max-w-full rounded bg-slate-100" />
        <div className="mt-8 h-64 rounded-2xl bg-slate-100" />
      </Panel>
      <span className="sr-only">Preparing live charts…</span>
    </section>
  );
}

function metricDisplayValue(metric: DashboardMetric): string | number {
  return metric.unit === "paise" ? formatINR(metric.value / 100) : metric.value;
}

function toneClass(tone: DashboardViewModel["activity"][number]["tone"]): string {
  if (tone === "orange") return "bg-signal-500";
  if (tone === "green") return "bg-emerald-500";
  if (tone === "blue") return "bg-brand-500";
  return "bg-slate-400";
}

function ContextCard({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  note: string;
}) {
  return (
    <div className="flex min-w-0 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-panel">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
        <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">{label}</p>
        <p className="mt-1 truncate text-lg font-bold tracking-[-0.025em] text-ink">{value}</p>
        <p className="mt-1 text-[10px] leading-4 text-slate-500">{note}</p>
      </div>
    </div>
  );
}

export function OperationsDashboard() {
  const { session, can } = useAuth();
  const [data, setData] = useState<DashboardViewModel | null>(null);
  const [source, setSource] = useState<DataSource>("checking");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  const load = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    setLoading(true);
    setError("");
    void (async () => {
      try {
        const payload = await api.request<unknown>("/admin/dashboard", {
          token: session.accessToken,
          signal: controller.signal,
        });
        if (!active) return;
        setData(adaptDashboardPayload(payload));
        setSource("api");
        setError("");
      } catch (requestError: unknown) {
        if (!active) return;
        setData(null);
        setSource("unavailable");
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : "The live dashboard response is invalid. No replacement data was substituted.",
        );
      } finally {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [session, version]);

  if (!can("dashboard.view")) {
    return (
      <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
        <div>
          <CircleAlert className="mx-auto h-8 w-8 text-red-500" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-ink">Dashboard access required</h1>
          <p className="mt-2 text-sm text-slate-600">Your role does not include the operations overview.</p>
        </div>
      </Panel>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <PageHeading
          eyebrow="Control room / Live read model"
          title="Operations at a glance"
          description="Prioritise current work, customer promises and money that needs attention. Times shown in Asia/Kolkata."
          actions={
            <div className="flex items-center gap-2">
              <SourcePill source={source} />
              <Button
                variant="secondary"
                size="sm"
                loading={loading}
                icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={load}
              >
                Refresh
              </Button>
            </div>
          }
        />
        <Panel className="grid min-h-[24rem] place-items-center p-8 text-center">
          <div className="max-w-md" role={error ? "alert" : "status"}>
            {loading ? (
              <LoaderCircle className="mx-auto h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
            ) : (
              <CircleAlert className="mx-auto h-8 w-8 text-red-500" aria-hidden="true" />
            )}
            <h2 className="mt-4 text-lg font-bold text-ink">
              {loading ? "Loading live operations" : "Live dashboard unavailable"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {loading ? "Validating the current database-derived operational summary…" : error}
            </p>
          </div>
        </Panel>
      </div>
    );
  }

  const urgentShown = data.unassigned.filter((booking) => booking.priority === "High").length;
  const unassignedMetric = data.metrics.find((metric) => metric.key === "unassigned");
  const quoteMetric = data.metrics.find((metric) => metric.key === "quotes");
  const workforceMetric = data.metrics.find((metric) => metric.key === "workforce");

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Control room / Live read model"
        title="Operations at a glance"
        description="Prioritise current work, customer promises and money that needs attention. Times shown in Asia/Kolkata."
        actions={
          <div className="flex items-center gap-2">
            <SourcePill source={source} />
            <Button
              variant="secondary"
              size="sm"
              loading={loading}
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={load}
            >
              Refresh
            </Button>
          </div>
        }
      />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7" aria-label="Seven live operational KPIs">
        {data.metrics.map((metric) => {
          const Icon = metricIcons[metric.key];
          const tone = metricTone[metric.tone];
          return (
            <Panel key={metric.key} className="relative overflow-hidden p-4">
              <div className="flex items-start justify-between gap-3">
                <span className={cn("grid h-9 w-9 place-items-center rounded-xl", tone.icon)}>
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className={cn("rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.06em]", tone.pill)}>
                  {tone.label}
                </span>
              </div>
              <p className="mt-5 text-2xl font-bold tracking-[-0.04em] text-ink tabular">{metricDisplayValue(metric)}</p>
              <p className="mt-1 text-xs font-semibold text-slate-700">{metric.label}</p>
              <p className="mt-2 min-h-8 text-[10px] leading-4 text-slate-500">{metric.note}</p>
            </Panel>
          );
        })}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Additional live operating context">
        <ContextCard
          icon={BadgeIndianRupee}
          label="Captured payments"
          value={formatINR(data.context.capturedRevenuePaise / 100)}
          note="All-time captured payment records"
        />
        <ContextCard
          icon={XCircle}
          label="Cancellation updates"
          value={data.context.cancellationsUpdatedToday}
          note="Cancelled bookings updated today"
        />
        <ContextCard
          icon={CreditCard}
          label="Open payment attempts"
          value={data.context.paymentAttemptsOpen}
          note="Pending, initiated or authorised payment rows"
        />
        <ContextCard
          icon={Layers3}
          label="Active service inventory"
          value={data.context.activeServiceCount}
          note={`Across ${data.context.activeCategoryCount} active categories`}
        />
      </section>

      <DashboardCharts
        bookingTrend={data.bookingTrend}
        pipeline={data.pipeline}
        servicesByCategory={data.servicesByCategory}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(19rem,0.65fr)]">
        <Panel className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
            <div>
              <h2 className="text-base font-bold tracking-[-0.02em] text-ink">Assignment attention queue</h2>
              <p className="mt-1 text-xs text-slate-500">Up to six unassigned bookings, ordered by promised window.</p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-800">
              <TimerReset className="h-3 w-3" aria-hidden="true" /> {urgentShown} urgent in {data.unassigned.length} shown
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <caption className="sr-only">Closest bookings awaiting employee assignment</caption>
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr className="text-[9px] uppercase tracking-[0.11em] text-slate-500">
                  <th className="px-5 py-3 font-bold sm:px-6">Booking</th>
                  <th className="px-4 py-3 font-bold">Service / area</th>
                  <th className="px-4 py-3 font-bold">Promise</th>
                  <th className="px-4 py-3 font-bold">Booking age</th>
                  <th className="px-5 py-3 text-right font-bold sm:px-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.unassigned.map((booking) => (
                  <tr key={booking.id} className="transition hover:bg-brand-50/35">
                    <td className="px-5 py-3.5 text-[10px] font-bold text-ink tabular sm:px-6">{booking.reference}</td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-bold text-slate-700">{booking.service}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{booking.locality}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-600">{booking.slot}</td>
                    <td className="px-4 py-3.5">
                      <p className="text-[10px] font-bold text-slate-700 tabular">{booking.age}</p>
                      <div className="mt-1"><StatusBadge status={booking.priority === "High" ? "awaiting_assignment" : "pending"} /></div>
                    </td>
                    <td className="px-5 py-3.5 text-right sm:px-6">
                      <Link
                        href={`/bookings?search=${encodeURIComponent(booking.reference)}`}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-ink px-3 text-[10px] font-bold text-white transition hover:bg-[#0A1C5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                      >
                        <UserRoundCheck className="h-3 w-3" aria-hidden="true" /> Assign
                      </Link>
                    </td>
                  </tr>
                ))}
                {data.unassigned.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-xs font-semibold text-slate-500 sm:px-6">
                      No bookings are currently awaiting assignment.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold tracking-[-0.02em] text-ink">Recent status activity</h2>
              <p className="mt-1 text-xs text-slate-500">Latest recorded booking status changes; times are Asia/Kolkata.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{data.activity.length} shown</span>
          </div>
          <div className="divide-y divide-slate-100 px-5">
            {data.activity.map((event) => (
              <div key={event.id} className="grid grid-cols-[2.7rem_0.65rem_minmax(0,1fr)] gap-2.5 py-3.5">
                <p className="pt-0.5 text-[9px] font-semibold text-slate-500 tabular">{event.time}</p>
                <div className="flex flex-col items-center">
                  <span className={cn("mt-1 h-2 w-2 rounded-full", toneClass(event.tone))} />
                  <span className="mt-1 w-px flex-1 bg-slate-100 last:hidden" />
                </div>
                <div>
                  <p className="text-xs font-bold leading-5 text-slate-700">{event.title}</p>
                  <p className="mt-0.5 text-[10px] leading-4 text-slate-500">{event.detail}</p>
                </div>
              </div>
            ))}
            {data.activity.length === 0 ? (
              <p className="py-10 text-center text-xs font-semibold text-slate-500">No booking status activity has been recorded yet.</p>
            ) : null}
          </div>
          <div className="border-t border-slate-100 px-5 py-3">
            <Link href="/audit" className="inline-flex items-center gap-2 rounded-md text-xs font-bold text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
              View audit trail <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Panel>
      </div>

      <section className="grid gap-3 md:grid-cols-3" aria-label="Operational shortcuts">
        {[
          { href: "/bookings", icon: Route, title: "Dispatch bookings", detail: `${unassignedMetric?.value ?? 0} requests await a professional` },
          { href: "/quotes", icon: MessageSquareText, title: "Review quote intake", detail: `${quoteMetric?.value ?? 0} requests need a decision` },
          { href: "/workforce", icon: UsersRound, title: "Check workforce", detail: `${workforceMetric?.value ?? 0} active professional records` },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-panel transition hover:-translate-y-0.5 hover:border-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
              <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink">{item.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" aria-hidden="true" />
          </Link>
        ))}
      </section>
    </div>
  );
}
