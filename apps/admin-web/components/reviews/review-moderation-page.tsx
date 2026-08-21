"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, MessageSquareText, RefreshCw, Star, XCircle } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button, Panel, TextareaField } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import {
  approveAdminReview,
  getAdminReviews,
  rejectAdminReview,
  type AdminReviewQueue,
  type AdminReviewQueueItem,
  type ReviewModerationStatus,
} from "@/lib/reviews-api";

const filters: Array<{ label: string; value: ReviewModerationStatus }> = [
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "All", value: "all" },
];

export function ReviewModerationPage() {
  const { can, session } = useAuth();
  const token = session?.accessToken ?? "";
  const [status, setStatus] = useState<ReviewModerationStatus>("pending");
  const [queue, setQueue] = useState<AdminReviewQueue>({ items: [], summary: { pending: 0, approved: 0, rejected: 0 } });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async (signal?: AbortSignal, showLoading = false) => {
    if (!token) return;
    if (showLoading) setLoading(true);
    setError("");
    try {
      setQueue(await getAdminReviews(status, token, signal));
    } catch (caught) {
      if (!signal?.aborted) {
        setError(caught instanceof ApiError ? caught.message : "Review queue could not be loaded.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [status, token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, true);
    return () => controller.abort();
  }, [load]);

  const countFor = useMemo(() => ({
    pending: queue.summary.pending,
    approved: queue.summary.approved,
    rejected: queue.summary.rejected,
    all: queue.summary.pending + queue.summary.approved + queue.summary.rejected,
  }), [queue.summary]);

  async function moderate(review: AdminReviewQueueItem, decision: "approve" | "reject") {
    setBusy(`${decision}:${review.id}`);
    setError("");
    setSuccess("");
    try {
      const next = decision === "approve"
        ? await approveAdminReview(review.id, notes[review.id] ?? "", token)
        : await rejectAdminReview(review.id, notes[review.id] ?? "", token);
      setQueue(next);
      setNotes((current) => ({ ...current, [review.id]: "" }));
      setSuccess(decision === "approve" ? "Review approved. Service rating will reflect it." : "Review rejected. It will not appear on services.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The review decision could not be saved.");
    } finally {
      setBusy("");
    }
  }

  if (!can("bookings.read")) {
    return <Panel className="p-8 text-center"><h1 className="text-xl font-extrabold text-ink">Reviews unavailable</h1><p className="mt-2 text-sm text-slate-600">Your role cannot read review moderation.</p></Panel>;
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-brand-600">Operations / Reviews</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl">Review moderation</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Approve customer reviews to include them in public service averages and comments. Reject unsuitable reviews to keep them out of service pages.</p>
          </div>
          <Button variant="secondary" icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />} onClick={() => void load(undefined, true)} loading={loading}>
            Refresh
          </Button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Metric label="Pending" value={queue.summary.pending} tone="amber" />
          <Metric label="Approved" value={queue.summary.approved} tone="emerald" />
          <Metric label="Rejected" value={queue.summary.rejected} tone="slate" />
        </div>
      </header>

      <div className="flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-panel" role="tablist" aria-label="Review status">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            role="tab"
            aria-selected={status === filter.value}
            className={`min-h-10 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition ${status === filter.value ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink"}`}
            onClick={() => setStatus(filter.value)}
          >
            {filter.label} {countFor[filter.value]}
          </button>
        ))}
      </div>

      {success ? <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />{success}</p> : null}
      {error ? <p className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert"><CircleAlert className="h-4 w-4" aria-hidden="true" />{error}</p> : null}

      {loading ? (
        <Panel className="grid min-h-64 place-items-center p-8 text-sm font-semibold text-slate-500">Loading review queue…</Panel>
      ) : queue.items.length ? (
        <div className="space-y-4">
          {queue.items.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              note={notes[review.id] ?? ""}
              onNote={(note) => setNotes((current) => ({ ...current, [review.id]: note }))}
              canManage={can("bookings.manage")}
              approveBusy={busy === `approve:${review.id}`}
              rejectBusy={busy === `reject:${review.id}`}
              onApprove={() => void moderate(review, "approve")}
              onReject={() => void moderate(review, "reject")}
            />
          ))}
        </div>
      ) : (
        <Panel className="grid min-h-64 place-items-center p-8 text-center">
          <div className="max-w-sm">
            <MessageSquareText className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-extrabold text-ink">No reviews in this queue</h2>
            <p className="mt-2 text-sm text-slate-500">New completed-service reviews will appear here after customers submit them.</p>
          </div>
        </Panel>
      )}
    </div>
  );
}

function ReviewCard({
  review,
  note,
  onNote,
  canManage,
  approveBusy,
  rejectBusy,
  onApprove,
  onReject,
}: {
  review: AdminReviewQueueItem;
  note: string;
  onNote: (note: string) => void;
  canManage: boolean;
  approveBusy: boolean;
  rejectBusy: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const services = review.serviceRequest.items.map((item) => item.variantName ? `${item.serviceName} · ${item.variantName}` : item.serviceName).join(", ");
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-sm font-extrabold text-white">
              {review.overallRating}
              <Star className="h-3.5 w-3.5 fill-white text-white" aria-hidden="true" />
            </span>
            <StatusPill status={review.moderationStatus} />
            <p className="text-xs font-medium text-slate-500">Submitted {formatDate(review.createdAt)}</p>
          </div>
          <p className="mt-4 whitespace-pre-wrap text-base leading-7 text-ink">{review.reviewText || "No written comment was submitted."}</p>
          <p className="mt-3 text-xs text-slate-500">Professionalism {displayScore(review.professionalismRating)} · Quality {displayScore(review.qualityRating)} · Punctuality {displayScore(review.punctualityRating)}</p>
          {review.moderationNote ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">Moderation note: {review.moderationNote}</p> : null}
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="font-extrabold text-ink">{review.customer.name}</p>
          <p className="mt-1 text-xs text-slate-500">{review.customer.mobile}</p>
          <Link href={`/bookings/${review.serviceRequest.id}`} className="mt-4 block rounded-xl border border-slate-200 bg-white p-3 text-sm font-bold text-brand-700 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
            {review.serviceRequest.reference}
            <span className="mt-1 block text-xs font-medium text-slate-500">{services || "Service booking"}</span>
          </Link>
        </div>
      </div>
      {canManage && review.moderationStatus === "pending" ? (
        <div className="mt-5 border-t border-slate-100 pt-5">
          <TextareaField
            id={`review-note-${review.id}`}
            label="Moderation note"
            value={note}
            onChange={(event) => onNote(event.target.value)}
            maxLength={1000}
            help="Optional internal context for this approval or rejection."
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <Button loading={approveBusy} onClick={onApprove} icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}>
              Approve
            </Button>
            <Button variant="danger" loading={rejectBusy} onClick={onReject} icon={<XCircle className="h-4 w-4" aria-hidden="true" />}>
              Reject
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone: "amber" | "emerald" | "slate" }) {
  const toneClass = tone === "amber" ? "text-amber-700" : tone === "emerald" ? "text-emerald-700" : "text-slate-700";
  return <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">{label}</p><p className={`mt-1 text-2xl font-extrabold ${toneClass}`}>{value}</p></div>;
}

function StatusPill({ status }: { status: AdminReviewQueueItem["moderationStatus"] }) {
  const classes = {
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-emerald-100 text-emerald-800",
    rejected: "bg-slate-200 text-slate-700",
  }[status];
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold capitalize ${classes}`}>{status}</span>;
}

function displayScore(value: number | null) {
  return value == null ? "n/a" : `${value}/5`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date);
}
