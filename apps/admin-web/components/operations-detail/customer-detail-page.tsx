"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Bell, MapPin, Phone, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  DetailFailure,
  DetailLoading,
  EmptyState,
  PermissionFailure,
  Section,
  formatDate,
  formatPaise,
  labelStatus,
} from "@/components/operations-detail/detail-shared";
import { StatusBadge } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import {
  getCustomerOperationsDetail,
  type CustomerDetail,
} from "@/lib/operations-detail-api";

export function CustomerDetailPage({ customerId }: { customerId: string }) {
  const { can, session } = useAuth();
  const token = session?.accessToken ?? "";
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (signal?: AbortSignal, showLoading = false) => {
    if (!token) return;
    if (showLoading) setLoading(true);
    setError("");
    try {
      setCustomer(await getCustomerOperationsDetail(customerId, token, signal));
    } catch (caught) {
      if (!signal?.aborted) setError(caught instanceof ApiError ? caught.message : "The customer record could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [customerId, token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, true);
    return () => controller.abort();
  }, [load]);

  if (!can("customers.read")) return <PermissionFailure resource="customer record" />;
  if (loading && !customer) return <DetailLoading label="Loading customer operations record" />;
  if (error && !customer) return <DetailFailure title="Customer unavailable" message={error} retry={() => void load(undefined, true)} />;
  if (!customer) return null;

  const activeAddresses = customer.addresses.filter((address) => !address.deletedAt);
  const deletedAddresses = customer.addresses.filter((address) => Boolean(address.deletedAt));

  return (
    <div className="space-y-6">
      <Link href="/customers" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to customers</Link>
      <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600">Customer operations record</p><h1 className="mt-2 flex items-center gap-3 text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl"><UserRound className="h-7 w-7 text-brand-600" aria-hidden="true" />{customer.name}</h1><p className="mt-2 text-sm text-slate-500">Customer since {formatDate(customer.createdAt, true)} · Last login {formatDate(customer.lastLoginAt)}</p></div>
          <StatusBadge status={customer.deletedAt ? "DELETED" : customer.status} />
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Bookings</p><p className="mt-1 text-2xl font-extrabold text-ink">{customer.summary.bookingCount}</p></div>
          <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Quote requests</p><p className="mt-1 text-2xl font-extrabold text-ink">{customer.summary.quoteCount}</p></div>
          <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Captured value</p><p className="mt-1 text-xl font-extrabold text-ink">{formatPaise(customer.summary.capturedPaise)}</p></div>
          <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Notifications</p><p className="mt-1 text-2xl font-extrabold text-ink">{customer.summary.notificationCount}</p></div>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start">
        <main className="space-y-6">
          <Section title="Booking history">
            {customer.serviceRequests.length ? <div className="space-y-3">{customer.serviceRequests.map((booking) => <Link key={booking.id} href={`/bookings/${booking.id}`} className="grid cursor-pointer gap-3 rounded-2xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div><p className="font-mono text-xs font-bold text-brand-700">{booking.reference}</p><p className="mt-1 text-sm font-extrabold text-ink">{booking.items.map((item) => `${item.serviceName}${item.quantity > 1 ? ` × ${item.quantity}` : ""}`).join(" · ") || "Service booking"}</p><p className="mt-1 text-xs text-slate-500">{formatDate(booking.scheduledStart)} · {labelStatus(booking.status)}</p></div><div className="text-right"><p className="font-extrabold text-ink">{formatPaise(booking.grandTotalPaise, booking.currency)}</p><p className="mt-1 text-xs text-slate-500">Paid {formatPaise(booking.amountPaidPaise, booking.currency)}</p></div></Link>)}</div> : <EmptyState>No booking has been recorded for this customer.</EmptyState>}
          </Section>

          <Section title="Quotation history">
            {customer.quoteRequests.length ? <div className="space-y-3">{customer.quoteRequests.map((quote) => <Link key={quote.id} href={`/quotes/${quote.id}`} className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><div><p className="font-mono text-xs font-bold text-brand-700">{quote.reference}</p><p className="mt-1 text-sm font-extrabold text-ink">{quote.service.name}</p><p className="mt-1 text-xs text-slate-500">{formatDate(quote.createdAt)} · {labelStatus(quote.status)}{quote.serviceRequests.length ? ` · Linked to ${quote.serviceRequests.map((booking) => booking.reference).join(", ")}` : ""}</p></div><p className="text-right text-sm font-extrabold text-ink">{quote.quotations[0]?.currentRevision ? formatPaise(quote.quotations[0].currentRevision.totalPaise, quote.quotations[0].currentRevision.currency) : "Not quoted"}</p></Link>)}</div> : <EmptyState>No quote request has been recorded.</EmptyState>}
          </Section>

          <Section title="Payments">
            {customer.payments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="pb-3">Reference</th><th className="pb-3">Booking</th><th className="pb-3">Method</th><th className="pb-3">Status</th><th className="pb-3 text-right">Amount</th></tr></thead><tbody className="divide-y divide-slate-100">{customer.payments.map((payment) => <tr key={payment.id}><td className="py-3"><Link href={`/payments/${payment.id}`} className="cursor-pointer font-mono text-xs font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">{payment.reference}</Link></td><td className="py-3 text-slate-600">{payment.serviceRequest?.reference ?? "—"}</td><td className="py-3 text-slate-600">{labelStatus(payment.method)}</td><td className="py-3"><StatusBadge status={payment.status} /></td><td className="py-3 text-right font-extrabold text-ink">{formatPaise(payment.amountPaise, payment.currency)}</td></tr>)}</tbody></table></div> : <EmptyState>No payment has been recorded.</EmptyState>}
          </Section>

          <Section title="Customer activity">
            {customer.activity.length ? <ol className="space-y-4">{customer.activity.map((event) => <li key={event.id} className="relative pl-7 before:absolute before:left-[7px] before:top-5 before:h-[calc(100%+0.5rem)] before:w-px before:bg-slate-200 last:before:hidden"><span className="absolute left-0 top-1 h-4 w-4 rounded-full border-4 border-white bg-brand-500 ring-1 ring-brand-200" /><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-extrabold text-ink">{event.title}</p><p className="mt-1 text-xs text-slate-500">{event.detail}{event.actor ? ` · ${event.actor.name}` : ""}</p></div><time className="text-xs text-slate-500">{formatDate(event.occurredAt)}</time></div></li>)}</ol> : <EmptyState>No customer activity has been recorded.</EmptyState>}
          </Section>
        </main>

        <aside className="space-y-6 xl:sticky xl:top-24">
          <Section title="Profile and contact">
            <dl className="space-y-3 text-sm"><div><dt className="text-xs font-bold text-slate-500">Mobile</dt><dd className="mt-1 flex items-center gap-2 font-semibold text-ink"><Phone className="h-4 w-4 text-brand-600" aria-hidden="true" />{customer.mobile}</dd><dd className="mt-1 text-xs text-slate-500">{customer.mobileVerified ? "Verified" : "Not verified"}</dd></div><div><dt className="text-xs font-bold text-slate-500">Email</dt><dd className="mt-1 font-semibold text-ink">{customer.email || "Not provided"}</dd></div><div><dt className="text-xs font-bold text-slate-500">Last updated</dt><dd className="mt-1 text-slate-700">{formatDate(customer.updatedAt)}</dd></div>{customer.deletedAt ? <div className="rounded-xl border border-red-100 bg-red-50 p-3"><dt className="text-xs font-bold text-red-800">Deleted record</dt><dd className="mt-1 text-xs text-red-700">Soft-deleted {formatDate(customer.deletedAt)}. Commercial history remains preserved.</dd></div> : null}</dl>
          </Section>

          <Section title="Active addresses" action={<MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />}>
            {activeAddresses.length ? <div className="space-y-3">{activeAddresses.map((address) => <article key={address.id} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-extrabold text-ink">{address.label}</p>{address.isDefault ? <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-800">Default</span> : null}</div><p className="mt-2 text-xs leading-5 text-slate-600">{address.recipientName} · {address.mobile}<br />{address.houseBuilding}{address.street ? `, ${address.street}` : ""}<br />{address.landmark ? `${address.landmark}, ` : ""}{address.locality}<br />{address.city}, {address.state} · {address.pincode}</p></article>)}</div> : <EmptyState>No active saved address.</EmptyState>}
          </Section>

          {deletedAddresses.length ? <Section title="Deleted addresses"><div className="space-y-3">{deletedAddresses.map((address) => <article key={address.id} className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 opacity-80"><div className="flex items-center justify-between gap-2"><p className="text-sm font-bold text-slate-700">{address.label}</p><span className="text-[10px] font-bold uppercase text-slate-500">Deleted</span></div><p className="mt-2 text-xs leading-5 text-slate-600">{address.houseBuilding}{address.street ? `, ${address.street}` : ""}<br />{address.locality}, {address.city} · {address.pincode}</p><p className="mt-2 text-[11px] text-slate-500">Deleted {formatDate(address.deletedAt)}</p></article>)}</div></Section> : null}

          <Section title="Notifications" action={<Bell className="h-4 w-4 text-slate-400" aria-hidden="true" />}>
            {customer.notifications.length ? <div className="max-h-[30rem] space-y-3 overflow-y-auto pr-1">{customer.notifications.map((notification) => <article key={notification.id} className="rounded-xl bg-slate-50 p-3"><div className="flex items-start justify-between gap-2"><p className="text-xs font-extrabold text-ink">{notification.title}</p><StatusBadge status={notification.status} /></div><p className="mt-2 text-xs leading-5 text-slate-600">{notification.body}</p><p className="mt-2 text-[11px] text-slate-500">{labelStatus(notification.channel)} · {formatDate(notification.createdAt)}</p>{notification.error ? <p className="mt-2 text-xs text-red-700">Delivery error: {notification.error}</p> : null}</article>)}</div> : <EmptyState>No notification has been recorded.</EmptyState>}
          </Section>
        </aside>
      </div>
    </div>
  );
}
