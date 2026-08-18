"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Ban, CreditCard, ReceiptText, UserRound } from "lucide-react";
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
  getPaymentOperationsDetail,
  type PaymentDetail,
} from "@/lib/operations-detail-api";

export function PaymentDetailPage({ paymentId }: { paymentId: string }) {
  const { can, session } = useAuth();
  const token = session?.accessToken ?? "";
  const [payment, setPayment] = useState<PaymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (signal?: AbortSignal, showLoading = false) => {
    if (!token) return;
    if (showLoading) setLoading(true);
    setError("");
    try {
      setPayment(await getPaymentOperationsDetail(paymentId, token, signal));
    } catch (caught) {
      if (!signal?.aborted) setError(caught instanceof ApiError ? caught.message : "The payment record could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [paymentId, token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, true);
    return () => controller.abort();
  }, [load]);

  if (!can("payments.read")) return <PermissionFailure resource="payment record" />;
  if (loading && !payment) return <DetailLoading label="Loading finance detail" />;
  if (error && !payment) return <DetailFailure title="Payment unavailable" message={error} retry={() => void load(undefined, true)} />;
  if (!payment) return null;

  const refundedPaise = payment.refunds
    .filter((refund) => ["REFUNDED", "PARTIALLY_REFUNDED"].includes(refund.status))
    .reduce((sum, refund) => sum + refund.amountPaise, 0);

  return (
    <div className="space-y-6">
      <Link href="/payments" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to payments</Link>
      <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"><div><p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-brand-600">{payment.reference}</p><h1 className="mt-2 flex items-center gap-3 text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl"><CreditCard className="h-7 w-7 text-brand-600" aria-hidden="true" />Payment record</h1><p className="mt-2 text-sm text-slate-500">Created {formatDate(payment.createdAt)} · Updated {formatDate(payment.updatedAt)}</p></div><StatusBadge status={payment.status} /></div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Payment amount</p><p className="mt-1 text-xl font-extrabold text-ink">{formatPaise(payment.amountPaise, payment.currency)}</p><p className="mt-1 text-xs text-slate-500">{labelStatus(payment.method)} · {payment.provider}</p></div><div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Refunded records</p><p className="mt-1 text-xl font-extrabold text-ink">{formatPaise(refundedPaise, payment.currency)}</p><p className="mt-1 text-xs text-slate-500">{payment.refunds.length} refund record{payment.refunds.length === 1 ? "" : "s"}</p></div><div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Booking outstanding</p><p className={`mt-1 text-xl font-extrabold ${payment.outstandingPaise ? "text-amber-700" : "text-emerald-700"}`}>{formatPaise(payment.outstandingPaise, payment.currency)}</p><p className="mt-1 text-xs text-slate-500">Reconciliation {labelStatus(payment.reconciliationStatus)}</p></div></div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start">
        <main className="space-y-6">
          <Section title="Transaction history">
            {payment.transactions.length ? <ol className="space-y-4">{payment.transactions.map((transaction) => <li key={transaction.id} className="relative pl-7 before:absolute before:left-[7px] before:top-5 before:h-[calc(100%+0.5rem)] before:w-px before:bg-slate-200 last:before:hidden"><span className="absolute left-0 top-1 h-4 w-4 rounded-full border-4 border-white bg-brand-500 ring-1 ring-brand-200" /><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-extrabold text-ink">{transaction.fromStatus ? `${labelStatus(transaction.fromStatus)} → ` : ""}{labelStatus(transaction.toStatus)}</p><p className="mt-1 text-xs text-slate-500">{transaction.providerTransactionId ? `Provider transaction ${transaction.providerTransactionId}` : "No provider transaction reference"}</p></div><div className="text-right"><p className="text-sm font-extrabold text-ink">{formatPaise(transaction.amountPaise, payment.currency)}</p><time className="mt-1 block text-xs text-slate-500">{formatDate(transaction.createdAt)}</time></div></div></li>)}</ol> : <EmptyState>No payment transaction has been recorded.</EmptyState>}
          </Section>

          <Section title="Refund records">
            {payment.refunds.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="pb-3">Reference</th><th className="pb-3">Created</th><th className="pb-3">Reason</th><th className="pb-3">Status</th><th className="pb-3 text-right">Amount</th></tr></thead><tbody className="divide-y divide-slate-100">{payment.refunds.map((refund) => <tr key={refund.id}><td className="py-3 font-mono text-xs font-bold text-brand-700">{refund.reference}</td><td className="py-3 text-slate-600">{formatDate(refund.createdAt)}</td><td className="max-w-xs py-3 text-slate-600">{refund.reason || "Not recorded"}</td><td className="py-3"><StatusBadge status={refund.status} /></td><td className="py-3 text-right font-extrabold text-ink">{formatPaise(refund.amountPaise, payment.currency)}</td></tr>)}</tbody></table></div> : <EmptyState>No refund has been recorded.</EmptyState>}
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4" role="note"><Ban className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" /><div><p className="text-sm font-extrabold text-amber-950">Refund creation disabled</p><p className="mt-1 text-xs leading-5 text-amber-800">{payment.refundCapability.reason}</p></div></div>
          </Section>

          <Section title="Linked booking and invoice">
            <Link href={`/bookings/${payment.serviceRequest.id}`} className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><div><p className="font-mono text-xs font-bold text-brand-700">{payment.serviceRequest.reference}</p><p className="mt-1 text-sm font-extrabold text-ink">{payment.serviceRequest.items.map((item) => item.serviceName).join(" · ") || "Service booking"}</p><p className="mt-1 text-xs text-slate-500">{labelStatus(payment.serviceRequest.status)}</p></div><div className="text-right"><p className="font-extrabold text-ink">{formatPaise(payment.serviceRequest.grandTotalPaise, payment.serviceRequest.currency)}</p><p className="mt-1 text-xs text-slate-500">Paid {formatPaise(payment.serviceRequest.amountPaidPaise, payment.serviceRequest.currency)}</p></div></Link>
            {payment.serviceRequest.invoice ? <article className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="flex items-center gap-2 font-mono text-xs font-bold text-brand-700"><ReceiptText className="h-4 w-4" aria-hidden="true" />{payment.serviceRequest.invoice.invoiceNumber}</p><p className="mt-1 text-xs text-slate-500">Issued {formatDate(payment.serviceRequest.invoice.issueDate, true)} · {labelStatus(payment.serviceRequest.invoice.status)}</p></div><p className="text-lg font-extrabold text-ink">{formatPaise(payment.serviceRequest.invoice.totalPaise)}</p></div><dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs"><dt className="text-slate-500">Invoice paid</dt><dd className="text-right font-bold">{formatPaise(payment.serviceRequest.invoice.amountPaidPaise)}</dd><dt className="text-slate-500">Invoice outstanding</dt><dd className="text-right font-extrabold text-ink">{formatPaise(payment.serviceRequest.invoice.outstandingPaise)}</dd></dl></article> : <p className="mt-4 text-xs text-slate-500">No invoice has been issued for the linked booking.</p>}
          </Section>
        </main>

        <aside className="space-y-6 xl:sticky xl:top-24">
          <Section title="Customer"><Link href={`/customers/${payment.customer.id}`} className="block cursor-pointer rounded-xl border border-slate-200 p-3 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><p className="flex items-center gap-2 font-extrabold text-ink"><UserRound className="h-4 w-4 text-brand-600" aria-hidden="true" />{payment.customer.name}</p><p className="mt-2 text-xs text-slate-600">{payment.customer.mobile}</p><p className="mt-1 text-xs text-slate-500">{payment.customer.email || "No email"} · {labelStatus(payment.customer.status)}</p></Link></Section>
          <Section title="Provider references"><dl className="space-y-3 text-sm"><div><dt className="text-xs font-bold text-slate-500">Provider</dt><dd className="mt-1 font-semibold text-ink">{payment.provider}</dd></div><div><dt className="text-xs font-bold text-slate-500">Provider transaction</dt><dd className="mt-1 break-all font-mono text-xs text-slate-700">{payment.providerTransactionId || "Not recorded"}</dd></div><div><dt className="text-xs font-bold text-slate-500">Method</dt><dd className="mt-1 text-slate-700">{labelStatus(payment.method)}</dd></div></dl></Section>
          <Section title="Reconciliation"><div className="flex items-center justify-between gap-3"><p className="text-sm font-bold text-ink">Current status</p><StatusBadge status={payment.reconciliationStatus} /></div><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs font-bold text-slate-500">Settlement reference</dt><dd className="mt-1 break-all font-mono text-xs text-slate-700">{payment.reconciliation.settlementReference || "Not recorded"}</dd></div><div><dt className="text-xs font-bold text-slate-500">Reconciled by</dt><dd className="mt-1 text-slate-700">{payment.reconciliation.reconciledBy?.name || "Not recorded"}</dd></div><div><dt className="text-xs font-bold text-slate-500">Reconciled at</dt><dd className="mt-1 text-slate-700">{formatDate(payment.reconciliation.reconciledAt)}</dd></div>{payment.reconciliation.note ? <div><dt className="text-xs font-bold text-slate-500">Reconciliation note</dt><dd className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-700">{payment.reconciliation.note}</dd></div> : null}</dl></Section>
        </aside>
      </div>
    </div>
  );
}
