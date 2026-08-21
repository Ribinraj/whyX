"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  MapPin,
  MessageSquareText,
  Phone,
  ShieldCheck,
  Star,
  UserRound,
  UserRoundCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  DetailFailure,
  DetailLoading,
  EmptyState,
  PermissionFailure,
  PrivateOperationsMedia,
  Section,
  asRecord,
  displayValue,
  formatDate,
  formatPaise,
  labelStatus,
} from "@/components/operations-detail/detail-shared";
import { Button, Panel, SelectField, StatusBadge, TextareaField } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import {
  addBookingInternalNote,
  approveBookingReview,
  assignBookingEmployee,
  cancelAdminBooking,
  getAssignableEmployees,
  getBookingOperationsDetail,
  type AssignableEmployee,
  type BookingDetail,
} from "@/lib/operations-detail-api";

const assignableStatuses = new Set([
  "AWAITING_ASSIGNMENT",
  "ASSIGNED",
  "EMPLOYEE_ACKNOWLEDGED",
  "VISIT_SCHEDULED",
  "EN_ROUTE",
  "ARRIVED",
  "SERVICE_STARTED",
  "WORK_IN_PROGRESS",
  "ADDITIONAL_WORK_APPROVAL_PENDING",
  "SERVICE_COMPLETED_BY_EMPLOYEE",
  "CUSTOMER_CONFIRMATION_PENDING",
  "ON_HOLD",
]);

function addressLines(snapshot: unknown): string[] {
  const address = asRecord(snapshot);
  return [
    [address.houseBuilding, address.street].filter(Boolean).join(", "),
    [address.landmark, address.locality].filter(Boolean).join(", "),
    [address.city, address.state, address.pincode].filter(Boolean).join(" · "),
  ].filter((line): line is string => Boolean(line));
}

function FinancialRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-1.5 text-sm ${strong ? "font-extrabold text-ink" : "text-slate-600"}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}

function ReviewStars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={`h-4 w-4 ${index < value ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function BookingDetailPage({ bookingId }: { bookingId: string }) {
  const { can, session } = useAuth();
  const token = session?.accessToken ?? "";
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelConfirmed, setCancelConfirmed] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [action, setAction] = useState<"note" | "cancel" | "assignment" | "review" | "">("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [employees, setEmployees] = useState<AssignableEmployee[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [assignmentReason, setAssignmentReason] = useState("");
  const [assignmentError, setAssignmentError] = useState("");

  const load = useCallback(async (signal?: AbortSignal, showLoading = false) => {
    if (!token) return;
    if (showLoading) setLoading(true);
    setError("");
    try {
      setBooking(await getBookingOperationsDetail(bookingId, token, signal));
    } catch (caught) {
      if (!signal?.aborted) {
        setError(caught instanceof ApiError ? caught.message : "The booking record could not be loaded.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [bookingId, token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, true);
    return () => controller.abort();
  }, [load]);

  const canAssign = can("bookings.assign");
  useEffect(() => {
    if (!booking || !token || !canAssign || !assignableStatuses.has(booking.status)) return;
    const controller = new AbortController();
    setEmployeesLoading(true);
    void getAssignableEmployees(booking, token, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setEmployees(rows);
      })
      .catch((caught) => {
        if (!controller.signal.aborted) {
          setAssignmentError(caught instanceof ApiError ? caught.message : "Available professionals could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setEmployeesLoading(false);
      });
    return () => controller.abort();
  }, [booking?.id, booking?.status, token, canAssign]);

  async function submitNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!note.trim()) {
      setNoteError("Enter an internal note before saving.");
      return;
    }
    setNoteError("");
    setAction("note");
    setActionError("");
    setSuccess("");
    try {
      await addBookingInternalNote(bookingId, note.trim(), token);
      setNote("");
      setSuccess("Internal note added and audited.");
      await load();
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "The internal note could not be saved.");
    } finally {
      setAction("");
    }
  }

  async function submitCancellation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cancelReason.trim().length < 10) {
      setCancelError("Provide a specific cancellation reason of at least 10 characters.");
      return;
    }
    if (!cancelConfirmed) {
      setCancelError("Confirm that you reviewed the operational and payment impact.");
      return;
    }
    setCancelError("");
    setAction("cancel");
    setActionError("");
    setSuccess("");
    try {
      const updated = await cancelAdminBooking(bookingId, cancelReason.trim(), token);
      setBooking(updated);
      setCancelReason("");
      setCancelConfirmed(false);
      setSuccess("Booking cancelled through the legal status transition and audit trail.");
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "The booking could not be cancelled.");
    } finally {
      setAction("");
    }
  }

  async function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!booking || !employeeId) {
      setAssignmentError("Choose an available professional.");
      return;
    }
    const hasActiveAssignment = booking.assignments.some((assignment) => assignment.status === "ACTIVE");
    if (hasActiveAssignment && !assignmentReason.trim()) {
      setAssignmentError("A reason is required when replacing the active professional.");
      return;
    }
    setAssignmentError("");
    setAction("assignment");
    setActionError("");
    setSuccess("");
    try {
      await assignBookingEmployee(
        booking.id,
        { employeeId, ...(assignmentReason.trim() ? { reason: assignmentReason.trim() } : {}) },
        token,
      );
      setEmployeeId("");
      setAssignmentReason("");
      setSuccess(hasActiveAssignment ? "Professional reassigned with an audited reason." : "Professional assigned to this booking.");
      await load();
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "The professional could not be assigned.");
    } finally {
      setAction("");
    }
  }

  async function approveReview() {
    setAction("review");
    setActionError("");
    setSuccess("");
    try {
      setBooking(await approveBookingReview(bookingId, token));
      setSuccess("Customer review approved for public service rating.");
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "The review could not be approved.");
    } finally {
      setAction("");
    }
  }

  if (!can("bookings.read")) return <PermissionFailure resource="booking record" />;
  if (loading && !booking) return <DetailLoading label="Loading booking operations record" />;
  if (error && !booking) {
    return <DetailFailure title="Booking unavailable" message={error} retry={() => void load(undefined, true)} />;
  }
  if (!booking) return null;

  const lines = addressLines(booking.addressSnapshot);
  const canManage = can("bookings.manage");
  const outstanding = Math.max(0, booking.grandTotalPaise - booking.amountPaidPaise);

  return (
    <div className="space-y-6">
      <Link href="/bookings" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to bookings
      </Link>

      <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-brand-600">{booking.reference}</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl">
              {booking.items[0]?.serviceName ?? "Service booking"}
              {booking.items.length > 1 ? ` +${booking.items.length - 1}` : ""}
            </h1>
            <p className="mt-2 text-sm text-slate-500">Created {formatDate(booking.createdAt)} · Source {labelStatus(booking.source)}</p>
          </div>
          <StatusBadge status={booking.status} />
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Scheduled visit</p><p className="mt-1 text-sm font-extrabold text-ink">{formatDate(booking.scheduledStart)}</p><p className="mt-1 text-xs text-slate-500">to {formatDate(booking.scheduledEnd)}</p></div>
          <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Authoritative total</p><p className="mt-1 text-xl font-extrabold text-ink">{formatPaise(booking.grandTotalPaise, booking.currency)}</p><p className="mt-1 text-xs text-slate-500">Paid {formatPaise(booking.amountPaidPaise, booking.currency)}</p></div>
          <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Outstanding</p><p className={`mt-1 text-xl font-extrabold ${outstanding ? "text-amber-700" : "text-emerald-700"}`}>{formatPaise(outstanding, booking.currency)}</p><p className="mt-1 text-xs text-slate-500">{booking.payments.length} payment record{booking.payments.length === 1 ? "" : "s"}</p></div>
        </div>
      </header>

      {success ? <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />{success}</p> : null}
      {actionError ? <p className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert"><CircleAlert className="h-4 w-4" aria-hidden="true" />{actionError}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start">
        <main className="space-y-6">
          <Section title="Booked services and immutable prices">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="text-xs text-slate-500"><tr><th className="pb-3">Service</th><th className="pb-3 text-right">Qty</th><th className="pb-3 text-right">Unit</th><th className="pb-3 text-right">Tax</th><th className="pb-3 text-right">Total</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {booking.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-4 pr-4"><p className="font-bold text-ink">{item.serviceName}</p><p className="mt-1 text-xs text-slate-500">{item.variantName || item.serviceCode}</p>{item.addons.map((addon) => <p key={addon.id} className="mt-1 text-xs text-brand-700">+ {addon.addonName} × {addon.quantity} · {formatPaise(addon.lineTotalPaise)}</p>)}</td>
                      <td className="py-4 text-right">{item.quantity}</td><td className="py-4 text-right">{formatPaise(item.unitPricePaise)}</td><td className="py-4 text-right">{item.taxRateBps / 100}%</td><td className="py-4 text-right font-extrabold text-ink">{formatPaise(item.lineTotalPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ml-auto mt-4 max-w-sm border-t border-slate-100 pt-3">
              <FinancialRow label="Subtotal" value={formatPaise(booking.subtotalPaise)} />
              <FinancialRow label="Discount" value={`−${formatPaise(booking.discountPaise)}`} />
              <FinancialRow label="Tax" value={formatPaise(booking.taxPaise)} />
              <FinancialRow label="Approved additional work" value={formatPaise(booking.additionalWorkPaise)} />
              <FinancialRow label="Grand total" value={formatPaise(booking.grandTotalPaise)} strong />
            </div>
          </Section>

          <Section title="Assignments and handoffs">
            {booking.assignments.length ? <div className="space-y-3">{booking.assignments.map((assignment) => <article key={assignment.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-extrabold text-ink">{assignment.employee.systemUser.name}</p><p className="mt-1 text-xs text-slate-500">{assignment.employee.employeeCode} · {labelStatus(assignment.employee.employmentType)} · {assignment.employee.systemUser.mobile}</p></div><StatusBadge status={assignment.status} /></div><p className="mt-3 text-xs text-slate-600">Assigned {formatDate(assignment.createdAt)} by {assignment.assignedBy.name}</p>{assignment.acknowledgedAt ? <p className="mt-1 text-xs text-slate-600">Acknowledged {formatDate(assignment.acknowledgedAt)}</p> : null}{assignment.endedAt ? <p className="mt-1 text-xs text-slate-600">Ended {formatDate(assignment.endedAt)}</p> : null}{assignment.reason ? <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{assignment.reason}</p> : null}</article>)}</div> : <EmptyState>No assignment has been recorded.</EmptyState>}
            {canAssign && assignableStatuses.has(booking.status) ? <form className="mt-5 border-t border-slate-100 pt-5" onSubmit={submitAssignment} noValidate><div className="mb-4 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><UserRoundCheck className="h-5 w-5" aria-hidden="true" /></span><div><h3 className="text-sm font-extrabold text-ink">Assign an eligible professional</h3><p className="mt-1 text-xs leading-5 text-slate-500">Candidates are filtered by this booking’s pincode, service mapping and availability. The API validates the final decision.</p></div></div><div className="grid gap-4 sm:grid-cols-2"><SelectField id="booking-employee" label="Professional" value={employeeId} onChange={(event) => { setEmployeeId(event.target.value); setAssignmentError(""); }} options={employees.map((employee) => ({ label: `${employee.systemUser.name} · ${employee.employeeCode} · ${labelStatus(employee.employmentType)}`, value: employee.id }))} placeholder={employeesLoading ? "Loading available professionals…" : employees.length ? "Choose a professional" : "No eligible professional found"} disabled={employeesLoading || !employees.length} required /><TextareaField id="booking-assignment-reason" label={booking.assignments.some((assignment) => assignment.status === "ACTIVE") ? "Reassignment reason" : "Assignment note"} value={assignmentReason} onChange={(event) => { setAssignmentReason(event.target.value); setAssignmentError(""); }} help={booking.assignments.some((assignment) => assignment.status === "ACTIVE") ? "Required when replacing the active professional." : "Optional dispatch context, retained in assignment history."} required={booking.assignments.some((assignment) => assignment.status === "ACTIVE")} /></div>{assignmentError ? <p className="mt-3 text-xs font-medium text-red-600" role="alert">{assignmentError}</p> : null}<Button className="mt-4" type="submit" loading={action === "assignment"} disabled={employeesLoading || !employees.length}>Assign professional</Button></form> : null}
          </Section>

          <Section title="Status timeline">
            <ol className="space-y-4">{booking.statusHistory.map((event, index) => <li key={event.id} className="relative pl-7 before:absolute before:left-[7px] before:top-5 before:h-[calc(100%+0.5rem)] before:w-px before:bg-slate-200 last:before:hidden"><span className="absolute left-0 top-1 h-4 w-4 rounded-full border-4 border-white bg-brand-500 ring-1 ring-brand-200" /><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-extrabold text-ink">{labelStatus(event.toStatus)}</p><p className="mt-1 text-xs text-slate-500">{event.actor.name}{event.reason ? ` · ${event.reason}` : ""}</p></div><time className="text-xs text-slate-500">{formatDate(event.createdAt)}</time></div>{index === booking.statusHistory.length - 1 && booking.cancellationReason ? <p className="mt-2 rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-800">Cancellation reason: {booking.cancellationReason}</p> : null}</li>)}</ol>
          </Section>

          <Section title="Private service proofs" action={<span className="text-xs font-semibold text-slate-500">{booking.photos.length} recorded</span>}>
            {!booking.capabilities.canReadServiceProofs && booking.photos.length ? <EmptyState>Your role can see proof metadata but cannot open private service media.</EmptyState> : booking.photos.length ? <div className="grid gap-4 sm:grid-cols-2">{booking.photos.map((photo, index) => <div key={photo.id}><div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-extrabold text-slate-700">{labelStatus(photo.photoType)}</p><p className="text-[11px] text-slate-500">{formatDate(photo.capturedAt ?? photo.createdAt)}</p></div>{photo.media ? <PrivateOperationsMedia asset={photo.media} token={token} label={`${labelStatus(photo.photoType)} service proof ${index + 1} for ${booking.reference}`} /> : <EmptyState>The proof metadata exists, but its private media asset is unavailable.</EmptyState>}{photo.caption ? <p className="mt-2 text-xs text-slate-600">{photo.caption}</p> : null}</div>)}</div> : <EmptyState>No service proof has been uploaded.</EmptyState>}
          </Section>

          <Section title="Additional work and customer approvals">
            {booking.additionalWork.length ? <div className="space-y-4">{booking.additionalWork.map((work) => <article key={work.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-extrabold text-ink">{work.description}</p><p className="mt-1 text-xs text-slate-500">Proposed by {work.proposedBy.name} · {formatDate(work.createdAt)}</p></div><div className="text-right"><StatusBadge status={work.status} /><p className="mt-2 text-sm font-extrabold text-ink">{formatPaise(work.totalPaise)}</p></div></div><ul className="mt-3 divide-y divide-slate-100 rounded-xl bg-slate-50 px-3">{work.items.map((item) => <li key={item.id} className="flex justify-between gap-3 py-2 text-xs"><span>{item.description} × {item.quantity}</span><strong>{formatPaise(item.lineTotalPaise)}</strong></li>)}</ul>{work.approvals.length ? <div className="mt-3 space-y-2">{work.approvals.map((approval) => <p key={approval.id} className={`rounded-xl p-3 text-xs ${approval.approved ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>{approval.approved ? "Approved" : "Rejected"} by {approval.actor.name} on {formatDate(approval.createdAt)}{approval.reason ? ` · ${approval.reason}` : ""}</p>)}</div> : <p className="mt-3 text-xs text-amber-700">No customer decision has been recorded.</p>}{work.unavailableMediaCount ? <p className="mt-3 text-xs text-amber-700">{work.unavailableMediaCount} historical attachment{work.unavailableMediaCount === 1 ? " is" : "s are"} unavailable through the secure media store.</p> : null}</article>)}</div> : <EmptyState>No additional-work proposal has been recorded.</EmptyState>}
          </Section>

          <Section title="Payments and invoice">
            {booking.payments.length ? <div className="space-y-3">{booking.payments.map((payment) => <Link key={payment.id} href={`/payments/${payment.id}`} className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><div><p className="font-mono text-xs font-bold text-brand-700">{payment.reference}</p><p className="mt-1 text-xs text-slate-500">{labelStatus(payment.method)} · {payment.provider} · {labelStatus(payment.reconciliationStatus)}</p></div><div className="text-right"><p className="font-extrabold text-ink">{formatPaise(payment.amountPaise, payment.currency)}</p><p className="mt-1 text-xs text-slate-500">{labelStatus(payment.status)}</p></div></Link>)}</div> : <EmptyState>No payment record has been created.</EmptyState>}
            {booking.invoice ? <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-xs font-bold text-brand-700">{booking.invoice.invoiceNumber}</p><p className="mt-1 text-xs text-slate-500">Issued {formatDate(booking.invoice.issueDate, true)} · {labelStatus(booking.invoice.status)}</p></div><p className="text-lg font-extrabold text-ink">{formatPaise(booking.invoice.totalPaise)}</p></div><div className="mt-3 grid gap-2 sm:grid-cols-2"><FinancialRow label="Paid" value={formatPaise(booking.invoice.amountPaidPaise)} /><FinancialRow label="Outstanding" value={formatPaise(booking.invoice.outstandingPaise)} strong /></div></div> : <p className="mt-4 text-xs text-slate-500">Invoice is not yet available.</p>}
          </Section>
        </main>

        <aside className="space-y-6 xl:sticky xl:top-24">
          <Section title="Customer and service address">
            <Link href={`/customers/${booking.customer.id}`} className="block cursor-pointer rounded-xl border border-slate-200 p-3 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><p className="flex items-center gap-2 font-extrabold text-ink"><UserRound className="h-4 w-4 text-brand-600" aria-hidden="true" />{booking.customer.name}</p><p className="mt-2 flex items-center gap-2 text-xs text-slate-600"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{booking.customer.mobile}</p><p className="mt-1 text-xs text-slate-500">{booking.customer.email || "No email"} · {labelStatus(booking.customer.status)}</p></Link>
            <div className="mt-4 flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" /><div>{lines.length ? lines.map((line) => <p key={line} className="text-sm leading-6 text-slate-700">{line}</p>) : <p className="text-sm text-slate-500">Address snapshot unavailable.</p>}<p className="mt-2 text-xs text-slate-500">Serviceability: {booking.pincode.locality || booking.pincode.code} · {booking.pincode.code}</p></div></div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><p className="flex items-center gap-2 font-bold text-ink"><CalendarClock className="h-4 w-4 text-brand-600" aria-hidden="true" />Stored in {booking.timezone}</p><p className="mt-1">Displayed in Asia/Kolkata.</p></div>
          </Section>

          {booking.quoteRequest ? <Section title="Quotation origin"><Link href={`/quotes/${booking.quoteRequest.id}`} className="block cursor-pointer rounded-xl border border-slate-200 p-3 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><p className="font-mono text-xs font-bold text-brand-700">{booking.quoteRequest.reference}</p><p className="mt-1 text-xs text-slate-500">{labelStatus(booking.quoteRequest.status)}{booking.quotation?.currentRevision ? ` · Revision ${booking.quotation.currentRevision.revisionNumber}` : ""}</p></Link></Section> : null}

          <Section title="Operations notes" action={<MessageSquareText className="h-4 w-4 text-slate-400" aria-hidden="true" />}>
            {booking.notes.length ? <div className="max-h-80 space-y-3 overflow-y-auto pr-1">{booking.notes.map((item) => <article key={item.id} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-ink">{item.actor.name}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.visibleToCustomer ? "bg-blue-100 text-blue-800" : "bg-slate-200 text-slate-700"}`}>{item.visibleToCustomer ? "Customer visible" : "Internal"}</span></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.note}</p><p className="mt-2 text-[11px] text-slate-500">{formatDate(item.createdAt)}</p></article>)}</div> : <EmptyState>No operations note has been recorded.</EmptyState>}
            {booking.capabilities.canAddInternalNote && canManage ? <form className="mt-4 border-t border-slate-100 pt-4" onSubmit={submitNote} noValidate><TextareaField id="booking-internal-note" label="New internal note" value={note} onChange={(event) => { setNote(event.target.value); setNoteError(""); }} maxLength={4000} help="Stored as internal and never shown to the customer." error={noteError} required /><Button className="mt-3" type="submit" loading={action === "note"}>Add internal note</Button></form> : null}
          </Section>

          {booking.capabilities.canCancel && canManage ? <Panel className="border-red-200 p-5"><h2 className="text-base font-extrabold text-red-900">Cancel booking</h2><p className="mt-2 text-xs leading-5 text-red-700">This uses the legal state transition, preserves the booking, and records the administrator and reason.</p><form className="mt-4" onSubmit={submitCancellation} noValidate><TextareaField id="booking-cancellation-reason" label="Cancellation reason" value={cancelReason} onChange={(event) => { setCancelReason(event.target.value); setCancelError(""); }} maxLength={2000} error={cancelError} required /><label className="mt-3 flex cursor-pointer items-start gap-2 text-xs leading-5 text-slate-700"><input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300 accent-red-600" checked={cancelConfirmed} onChange={(event) => { setCancelConfirmed(event.target.checked); setCancelError(""); }} />I reviewed assignment, service progress, and payment/refund impact.</label><Button className="mt-4" type="submit" variant="danger" loading={action === "cancel"}>Cancel booking</Button></form></Panel> : null}

          {booking.review ? (
            <Section
              title="Review moderation"
              action={
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${booking.review.approved ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {booking.review.approved ? "Approved" : "Pending"}
                </span>
              }
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-2xl font-extrabold text-ink">{booking.review.overallRating}/5</p>
                    <ReviewStars value={booking.review.overallRating} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Professionalism {displayValue(booking.review.professionalismRating)} · Quality {displayValue(booking.review.qualityRating)} · Punctuality {displayValue(booking.review.punctualityRating)}
                  </p>
                </div>
              </div>
              {booking.review.reviewText ? <p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">{booking.review.reviewText}</p> : <p className="mt-4 text-sm text-slate-500">No written comment was submitted.</p>}
              <p className="mt-3 text-[11px] font-medium text-slate-500">
                Submitted {formatDate(booking.review.createdAt)}
                {booking.review.approvedAt ? ` · Approved ${formatDate(booking.review.approvedAt)}` : ""}
              </p>
              {!booking.review.approved && canManage ? (
                <Button className="mt-4" type="button" loading={action === "review"} onClick={approveReview}>
                  Approve public review
                </Button>
              ) : null}
            </Section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
