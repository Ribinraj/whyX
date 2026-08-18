"use client";

import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  FileImage,
  FileText,
  MessageSquareText,
  PencilLine,
  ReceiptText,
  RotateCw,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button, buttonClassName } from "@/components/ui/button";
import { StatePanel } from "@/components/ui/state-panel";
import {
  acceptQuoteRequest,
  addQuoteInformation,
  fetchPrivateQuoteMedia,
  getQuoteRequest,
  rejectQuoteRequest,
  requestQuoteRevision,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { QuotationRevision, QuoteMediaAsset, QuoteRequestDetail } from "@/lib/types";

function formatDate(value: string | null, withTime = true): string {
  if (!value) return "Not set";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Kolkata",
  });
}

function scheduleIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const timestamp = Date.parse(`${value}:00+05:30`);
  if (!Number.isFinite(timestamp) || timestamp <= Date.now()) return null;
  return new Date(timestamp).toISOString();
}

function idempotencyKey(quoteId: string): string {
  const nonce = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `quote:${quoteId}:${nonce}`.slice(0, 100);
}

function answerText(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not provided";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(answerText).join(", ");
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key.replaceAll("_", " ")}: ${answerText(item)}`)
      .join(" · ");
  }
  return String(value);
}

function addressText(snapshot: Record<string, unknown>): string {
  return [
    snapshot.houseBuilding,
    snapshot.street,
    snapshot.landmark,
    snapshot.locality,
    snapshot.city,
    snapshot.state,
    snapshot.pincode,
  ].filter((value): value is string => typeof value === "string" && Boolean(value.trim())).join(", ");
}

export function QuoteDetailPage({ quoteId }: { quoteId: string }) {
  const router = useRouter();
  const { profile, hydrated, sessionStatus, revalidateSession } = useAuth();
  const [quote, setQuote] = useState<QuoteRequestDetail>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [information, setInformation] = useState("");
  const [revisionMessage, setRevisionMessage] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [captureDevelopmentPayment, setCaptureDevelopmentPayment] = useState(true);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [action, setAction] = useState<"information" | "revision" | "accept" | "reject" | "">("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const acceptanceKey = useRef({ quoteId, key: idempotencyKey(quoteId) });
  if (acceptanceKey.current.quoteId !== quoteId) {
    acceptanceKey.current = { quoteId, key: idempotencyKey(quoteId) };
  }

  const focusFeedback = useCallback(() => {
    window.requestAnimationFrame(() => feedbackRef.current?.focus());
  }, []);

  const load = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setQuote(await getQuoteRequest(quoteId));
    } catch (caught) {
      setError(caught instanceof Error
        ? caught.message
        : "This quotation request could not be loaded. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [profile, quoteId]);

  useEffect(() => { void load(); }, [load]);

  async function submitInformation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote || !information.trim()) {
      setActionError("Add the requested information before sending your reply.");
      focusFeedback();
      return;
    }
    setAction("information");
    setActionError("");
    setSuccess("");
    try {
      setQuote(await addQuoteInformation(quote.id, information.trim()));
      setInformation("");
      setSuccess("Your information was sent to the WhyX quotation team.");
      focusFeedback();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Your reply could not be sent. Refresh the request before trying again.");
      focusFeedback();
    } finally {
      setAction("");
    }
  }

  async function submitRevisionRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote || revisionMessage.trim().length < 10) {
      setActionError("Describe the requested quotation changes in at least 10 characters.");
      focusFeedback();
      return;
    }
    setAction("revision");
    setActionError("");
    setSuccess("");
    try {
      setQuote(await requestQuoteRevision(quote.id, revisionMessage.trim()));
      setRevisionMessage("");
      setSuccess("Your revision request was recorded. The current offer remains in the history while WhyX prepares a new revision.");
      focusFeedback();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "The revision request could not be sent. Refresh the quotation and try again.");
      focusFeedback();
    } finally {
      setAction("");
    }
  }

  async function submitAcceptance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quote) return;
    const instant = scheduleIso(scheduledStart);
    if (!instant) {
      setActionError("Choose a future visit date and time in Asia/Kolkata.");
      focusFeedback();
      return;
    }
    setAction("accept");
    setActionError("");
    setSuccess("");
    try {
      const booking = await acceptQuoteRequest(quote.id, {
        scheduledStart: instant,
        idempotencyKey: acceptanceKey.current.key,
        captureDevelopmentPayment:
          process.env.NODE_ENV !== "production"
            && process.env.NEXT_PUBLIC_APP_ENV === "development"
            && captureDevelopmentPayment,
      });
      router.push(`/bookings/${booking.id}`);
    } catch (caught) {
      try {
        const latest = await getQuoteRequest(quote.id);
        setQuote(latest);
        const linkedBooking = latest.serviceRequests[0];
        if (linkedBooking) {
          setSuccess("Your quotation was accepted and a booking was created. Open the booking to review or continue its payment state.");
          focusFeedback();
          return;
        }
      } catch {
        // The original error remains the most useful recovery state if the status check also fails.
      }
      setActionError(caught instanceof Error
        ? caught.message
        : "The quotation could not be accepted. Check its validity and selected schedule, then try again.");
      focusFeedback();
    } finally {
      setAction("");
    }
  }

  async function confirmRejection(reason: string) {
    if (!quote) return;
    setAction("reject");
    setActionError("");
    setSuccess("");
    try {
      setQuote(await rejectQuoteRequest(quote.id, reason));
      setRejectDialogOpen(false);
      setSuccess("The quotation was declined and your reason was recorded.");
      focusFeedback();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "The quotation could not be declined. Refresh the request before trying again.";
      setActionError(message);
      throw new Error(message);
    } finally {
      setAction("");
    }
  }

  if (!hydrated || sessionStatus === "checking" || loading) return <QuoteSkeleton />;
  if (sessionStatus === "expired") {
    return <div className="page-shell py-14"><StatePanel type="error" title="Your session expired" description="Sign in again before viewing quotation messages, private evidence, or commercial revisions."><Link href={`/login?next=/quotes/${encodeURIComponent(quoteId)}`} className={buttonClassName("primary", "lg", "mt-6")}>Sign in again <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></StatePanel></div>;
  }
  if (sessionStatus === "unavailable") {
    return <div className="page-shell py-14"><StatePanel type="error" title="Account verification is unavailable" description="WhyX could not verify your session, so no private quotation details are shown." actionLabel="Try again" onAction={() => void revalidateSession()} /></div>;
  }
  if (sessionStatus !== "authenticated" || !profile) {
    return <div className="page-shell py-14"><StatePanel type="empty" title="Sign in to review this quotation" description="Quotation messages, evidence and commercial revisions are protected by mobile OTP."><Link href={`/login?next=/quotes/${encodeURIComponent(quoteId)}`} className={buttonClassName("primary", "lg", "mt-6")}>Sign in with OTP <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></StatePanel></div>;
  }
  if (error) return <div className="page-shell py-14"><StatePanel type="error" title="Quotation unavailable" description={error} actionLabel="Try again" onAction={() => void load()} /></div>;
  if (!quote) return <div className="page-shell py-14"><StatePanel type="empty" title="Quotation not found" description="This quotation is not available in your account." /></div>;

  const currentQuotation = quote.quotations.find((quotation) => quotation.currentRevision) ?? quote.quotations[0];
  const currentRevision = currentQuotation?.currentRevision;
  const linkedBooking = quote.serviceRequests[0];
  const allRevisions = currentQuotation?.revisions ?? [];
  const nonMediaAnswers = quote.answers.filter((answer) => !answer.media.length && answer.value !== null);
  const latestStatus = quote.statusHistory.at(-1);
  const customerRequestedRevision = quote.status === "MORE_INFO_REQUIRED"
    && latestStatus?.reason === "Customer requested a quotation revision";

  return (
    <div className="page-shell py-8 sm:py-12">
      <Link href="/account#quotes" className="inline-flex min-h-10 items-center gap-1 rounded-full text-xs font-bold text-[#5D6A81] hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />All quote requests</Link>

      <header className="mt-4 overflow-hidden rounded-[2rem] bg-ink text-white shadow-float">
        <div className="locator-grid grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div><p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-white/55">{quote.reference}</p><h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">{quote.service.name}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">Every message and commercial revision remains attached to this request. Only the current server-approved revision can create a booking.</p></div>
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.1em]">{quote.status.replaceAll("_", " ")}</span>{linkedBooking ? <Link href={`/bookings/${linkedBooking.id}`} className={buttonClassName("primary", "sm")}>Open booking <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link> : null}</div>
        </div>
      </header>

      {success ? <p ref={feedbackRef} tabIndex={-1} role="status" className="mt-5 flex items-start gap-2 rounded-2xl border border-[#B9DDC9] bg-[#EFFAF4] p-4 text-sm font-semibold text-success focus:outline-none focus-visible:ring-2 focus-visible:ring-success"><CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />{success}</p> : null}
      {actionError ? <p ref={feedbackRef} tabIndex={-1} role="alert" className="mt-5 flex items-start gap-2 rounded-2xl border border-[#EFC5C0] bg-[#FFF5F3] p-4 text-sm text-[#9B241B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318]"><CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />{actionError}</p> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <main className="space-y-6">
          {currentRevision ? <section className="surface-card overflow-hidden"><div className="border-b border-[#DEE6F1] bg-[#F2F6FC] p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">Current commercial offer</p><h2 className="display-title mt-2 text-2xl">Revision {currentRevision.revisionNumber}</h2><p className="mt-2 text-xs text-[#65728A]">Sent {formatDate(currentRevision.createdAt)} · Valid until {formatDate(currentRevision.validUntil)}</p></div><p className="font-display text-3xl font-bold text-ink">{formatMoney(currentRevision.totalPaise)}</p></div></div><RevisionBody revision={currentRevision} /></section> : <section className="surface-card p-6"><p className="eyebrow">Commercial offer</p><h2 className="display-title mt-2 text-2xl">The quotation team is reviewing your request.</h2><p className="mt-3 text-sm leading-6 text-[#59667D]">A priced revision will appear here after the scope and evidence are clear.</p></section>}

          {customerRequestedRevision ? <section className="rounded-3xl border border-[#BFD1EB] bg-[#F2F7FD] p-5 sm:p-6" aria-labelledby="revision-requested-title"><p className="eyebrow text-brand">Revision requested</p><h2 id="revision-requested-title" className="display-title mt-2 text-2xl">WhyX is reviewing your requested changes.</h2><p className="mt-2 text-sm leading-6 text-[#53617A]">The previous revision remains visible and immutable. Accept and reject actions return when a new revision is sent.</p></section> : null}

          {quote.status === "MORE_INFO_REQUIRED" && !customerRequestedRevision ? <section className="rounded-3xl border border-[#F0D5B8] bg-[#FFF8F0] p-5 sm:p-6"><p className="eyebrow text-[#A45008]">Reply needed</p><h2 className="display-title mt-2 text-2xl">Add the requested information</h2><p className="mt-2 text-sm leading-6 text-[#6E5948]">Your reply returns this request to the quotation team without changing any historic revision.</p><form className="mt-5" onSubmit={submitInformation}><label htmlFor="quote-information" className="text-sm font-bold">Your reply</label><textarea id="quote-information" className="input-shell mt-2 min-h-32 resize-y py-3" value={information} onChange={(event) => setInformation(event.target.value)} placeholder="Add the measurements, access details, material preference, or other information the quotation team requested." maxLength={4000} required disabled={Boolean(action)} /><Button type="submit" variant="secondary" className="mt-4" loading={action === "information"} disabled={Boolean(action) && action !== "information"}>Send information</Button></form></section> : null}

          <section className="surface-card p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><MessageSquareText aria-hidden="true" className="h-5 w-5" /></span><div><p className="eyebrow">Conversation</p><h2 className="display-title mt-1 text-2xl">Scope decisions</h2></div></div>{quote.messages.length ? <ol className="mt-6 space-y-4">{quote.messages.map((message) => <li key={message.id} className={`max-w-[92%] rounded-2xl p-4 ${message.actorType === "CUSTOMER" ? "ml-auto bg-brand text-white" : "border border-[#DCE4EF] bg-[#F7F9FC]"}`}><div className="flex flex-wrap items-center justify-between gap-3 text-[0.68rem] font-bold uppercase tracking-[0.08em]"><span>{message.actorType === "CUSTOMER" ? "You" : message.actor.name}</span><time className={message.actorType === "CUSTOMER" ? "text-white/65" : "text-[#74819A]"}>{formatDate(message.createdAt)}</time></div><p className={`mt-2 whitespace-pre-wrap text-sm leading-6 ${message.actorType === "CUSTOMER" ? "text-white/90" : "text-[#4F5D74]"}`}>{message.message}</p></li>)}</ol> : <p className="mt-5 text-sm leading-6 text-[#65728A]">No clarification messages have been exchanged yet.</p>}</section>

          <section className="surface-card p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><ReceiptText aria-hidden="true" className="h-5 w-5" /></span><div><p className="eyebrow">Revision ledger</p><h2 className="display-title mt-1 text-2xl">Immutable offers</h2></div></div>{allRevisions.length ? <div className="mt-6 space-y-4">{allRevisions.map((revision) => <details key={revision.id} className="group rounded-2xl border border-[#DCE4EF] bg-white" open={revision.id === currentRevision?.id}><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><span><span className="block text-sm font-bold">Revision {revision.revisionNumber}{revision.id === currentRevision?.id ? " · Current" : ""}</span><span className="mt-1 block text-xs text-[#65728A]">{formatDate(revision.createdAt)}</span></span><strong>{formatMoney(revision.totalPaise)}</strong></summary><div className="border-t border-[#E5EBF3]"><RevisionBody revision={revision} compact /></div></details>)}</div> : <p className="mt-5 text-sm text-[#65728A]">No commercial revision has been sent yet.</p>}<p className="mt-5 flex items-start gap-2 border-t border-[#E5EBF3] pt-4 text-xs leading-5 text-[#65728A]"><ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" />Later revisions never overwrite earlier paise values. Acceptance is tied to the current revision and creates at most one booking for the same decision.</p></section>
        </main>

        <aside className="space-y-5 lg:sticky lg:top-28">
          {quote.status === "QUOTED" && currentRevision ? <section className="surface-card p-5" aria-labelledby="customer-decision-title"><p className="eyebrow">Customer decision</p><h2 id="customer-decision-title" className="display-title mt-2 text-xl">Review revision {currentRevision.revisionNumber}</h2><p className="mt-2 text-xs leading-5 text-[#65728A]">The API rechecks the current revision, validity, service schedule, and recorded paise totals.</p><form className="mt-5" onSubmit={submitAcceptance}><label htmlFor="quote-schedule" className="text-sm font-bold">Preferred visit</label><input id="quote-schedule" type="datetime-local" className="input-shell mt-2" value={scheduledStart} onChange={(event) => setScheduledStart(event.target.value)} required disabled={Boolean(action)} />{process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_APP_ENV === "development" ? <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-2xl border border-[#F0D5B8] bg-[#FFF8F0] p-3 text-xs leading-5 text-[#6E5948]"><input type="checkbox" className="mt-1 h-4 w-4 accent-brand" checked={captureDevelopmentPayment} onChange={(event) => setCaptureDevelopmentPayment(event.target.checked)} disabled={Boolean(action)} />Simulate sandbox payment capture after acceptance. Development only; no money moves.</label> : null}<Button type="submit" className="mt-4 w-full" loading={action === "accept"} disabled={Boolean(action) && action !== "accept"}>Accept {formatMoney(currentRevision.totalPaise)}</Button></form><form className="mt-5 border-t border-[#E5EBF3] pt-5" onSubmit={submitRevisionRequest}><div className="flex items-center gap-2"><PencilLine aria-hidden="true" className="h-4 w-4 text-brand" /><h3 className="text-sm font-bold">Need the quotation changed?</h3></div><p className="mt-2 text-xs leading-5 text-[#65728A]">Describe the exact scope or commercial change. This requests a new revision; it never edits revision {currentRevision.revisionNumber}.</p><label htmlFor="quote-revision-message" className="mt-3 block text-xs font-bold">Requested changes</label><textarea id="quote-revision-message" className="input-shell mt-2 min-h-28 resize-y py-3 text-sm" value={revisionMessage} onChange={(event) => setRevisionMessage(event.target.value)} placeholder="For example: remove polishing, keep only the structural repair, and show the revised tax-inclusive total." minLength={10} maxLength={4000} required disabled={Boolean(action)} /><Button type="submit" variant="outline" size="sm" className="mt-3 w-full" loading={action === "revision"} disabled={Boolean(action) && action !== "revision"}>Request a revision</Button></form><div className="mt-5 border-t border-[#E5EBF3] pt-5"><p className="text-xs leading-5 text-[#65728A]">If you no longer want this work, decline it with a recorded reason. This is separate from requesting changes.</p><Button type="button" variant="danger" size="sm" className="mt-3 w-full" onClick={() => setRejectDialogOpen(true)} disabled={Boolean(action)}><Ban aria-hidden="true" className="h-4 w-4" />Decline quotation</Button></div></section> : null}

          {linkedBooking ? <section className="rounded-3xl border border-[#B9DDC9] bg-[#EFFAF4] p-5"><p className="eyebrow text-success">Booking created</p><h2 className="display-title mt-2 text-xl">Continue with {linkedBooking.reference}</h2><p className="mt-2 text-xs leading-5 text-[#526A5D]">The linked booking is authoritative for schedule and payment status after acceptance.</p><Link href={`/bookings/${linkedBooking.id}`} className={buttonClassName("secondary", "sm", "mt-4 w-full")}>Open booking <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></section> : null}

          <section className="surface-card p-5"><div className="flex items-center gap-2"><FileText aria-hidden="true" className="h-4 w-4 text-brand" /><h2 className="display-title text-xl">Request snapshot</h2></div>{addressText(quote.addressSnapshot) ? <div className="mt-4 rounded-2xl bg-canvas p-3"><p className="text-xs font-bold text-[#65728A]">Service address</p><p className="mt-1 text-sm leading-6">{addressText(quote.addressSnapshot)}</p></div> : null}<dl className="mt-4 space-y-4">{nonMediaAnswers.map((answer) => <div key={answer.id}><dt className="text-xs font-bold text-[#65728A]">{answer.field.label}</dt><dd className="mt-1 whitespace-pre-wrap text-sm leading-6">{answerText(answer.value)}</dd></div>)}</dl></section>

          <section className="surface-card p-5"><div className="flex items-center gap-2"><FileImage aria-hidden="true" className="h-4 w-4 text-brand" /><h2 className="display-title text-xl">Submitted evidence</h2></div>{quote.media.length ? <ul className="mt-4 space-y-3">{quote.media.map((asset, index) => <li key={asset.id}><PrivateMediaCard asset={asset} label={`Quotation evidence ${index + 1}`} /></li>)}</ul> : <p className="mt-4 text-sm text-[#65728A]">No image or document evidence is attached.</p>}</section>

          <section className="surface-card p-5"><div className="flex items-center gap-2"><CalendarClock aria-hidden="true" className="h-4 w-4 text-brand" /><h2 className="display-title text-xl">Status record</h2></div><ol className="mt-4 space-y-3">{quote.statusHistory.map((event) => <li key={event.id} className="border-l-2 border-[#C8D6EA] pl-3"><p className="text-xs font-bold">{event.toStatus.replaceAll("_", " ")}</p><p className="mt-1 text-[0.68rem] text-[#74819A]">{formatDate(event.createdAt)}{event.reason ? ` · ${event.reason}` : ""}</p></li>)}</ol></section>
        </aside>
      </div>

      {rejectDialogOpen && currentRevision ? <RejectQuoteDialog revision={currentRevision} busy={action === "reject"} onClose={() => setRejectDialogOpen(false)} onConfirm={confirmRejection} /> : null}
    </div>
  );
}

function PrivateMediaCard({ asset, label }: { asset: QuoteMediaAsset; label: string }) {
  const [attempt, setAttempt] = useState(0);
  const [objectUrl, setObjectUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let createdUrl = "";
    setObjectUrl("");
    setLoading(true);
    setError("");
    void fetchPrivateQuoteMedia(asset, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(caught instanceof Error ? caught.message : "The private evidence could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [asset, attempt]);

  return <article className="overflow-hidden rounded-2xl border border-[#DCE4EF] bg-white"><div className="grid min-h-40 place-items-center bg-[#F7F9FC]">{loading ? <div role="status" className="text-center text-xs font-semibold text-[#65728A]"><span className="mx-auto block h-7 w-7 animate-spin rounded-full border-2 border-[#CAD5E5] border-t-brand" />Loading private evidence…</div> : null}{!loading && error ? <div role="alert" className="p-4 text-center"><CircleAlert aria-hidden="true" className="mx-auto h-5 w-5 text-[#B42318]" /><p className="mt-2 text-xs leading-5 text-[#8F1B13]">{error}</p><Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setAttempt((value) => value + 1)}><RotateCw aria-hidden="true" className="h-3.5 w-3.5" />Retry file</Button></div> : null}{!loading && objectUrl && asset.mediaType === "IMAGE" ? <Image src={objectUrl} alt={label} unoptimized width={640} height={480} className="max-h-72 w-full object-contain" /> : null}{!loading && objectUrl && asset.mediaType !== "IMAGE" ? <a href={objectUrl} target="_blank" rel="noreferrer" className={buttonClassName("outline", "sm")}><FileText aria-hidden="true" className="h-4 w-4" />Open private {asset.extension.toUpperCase()}</a> : null}</div><div className="flex items-center justify-between gap-3 px-3 py-2 text-[0.68rem] text-[#65728A]"><span>{asset.mimeType}</span><span>{Math.max(1, Math.ceil(asset.sizeBytes / 1024))} KB</span></div></article>;
}

function RejectQuoteDialog({ revision, busy, onClose, onConfirm }: { revision: QuotationRevision; busy: boolean; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLElement>(null);
  useDialogLifecycle(dialogRef, onClose, busy);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason.trim().length < 10) {
      setError("Enter at least 10 characters explaining why you are declining.");
      dialogRef.current?.querySelector<HTMLTextAreaElement>("#quote-rejection")?.focus();
      return;
    }
    setError("");
    try {
      await onConfirm(reason.trim());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The quotation could not be declined. Try again.");
    }
  }

  return createPortal(<div className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="presentation"><section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="reject-quote-title" aria-describedby="reject-quote-description" className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-white p-5 shadow-float sm:rounded-[2rem] sm:p-7"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#FFF1EF] text-[#A33127]"><Ban aria-hidden="true" className="h-5 w-5" /></span><h2 id="reject-quote-title" className="display-title mt-5 text-2xl">Decline revision {revision.revisionNumber}?</h2><p id="reject-quote-description" className="mt-2 text-sm leading-6 text-[#53617A]">This records a final rejection of the current {formatMoney(revision.totalPaise)} quotation. If the scope or price should change instead, keep it and use “Request a revision”.</p><form className="mt-5" onSubmit={submit} noValidate><label htmlFor="quote-rejection" className="text-sm font-bold">Reason for declining</label><textarea id="quote-rejection" className="input-shell mt-2 min-h-28 resize-y py-3" value={reason} onChange={(event) => { setReason(event.target.value); setError(""); }} placeholder="For example: I no longer need this work because the repair was completed elsewhere." minLength={10} maxLength={2000} required disabled={busy} aria-invalid={Boolean(error)} aria-describedby={error ? "quote-rejection-error" : "reject-quote-description"} />{error ? <p id="quote-rejection-error" role="alert" className="mt-2 text-xs font-semibold text-[#B42318]">{error}</p> : null}<div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button data-safe-action type="button" variant="outline" disabled={busy} onClick={onClose}>Keep quotation</Button><Button type="submit" variant="danger" loading={busy}>Confirm decline</Button></div></form></section></div>, document.body);
}

function useDialogLifecycle(dialogRef: RefObject<HTMLElement | null>, onClose: () => void, busy: boolean) {
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const busyRef = useRef(busy); busyRef.current = busy;
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) closeRef.current();
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>("[data-safe-action]")?.focus());
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [dialogRef]);
}

function RevisionBody({ revision, compact = false }: { revision: QuotationRevision; compact?: boolean }) {
  return <div className={compact ? "p-4" : "p-5 sm:p-6"}><ul className="divide-y divide-[#E5EBF3]">{revision.items.map((item) => <li key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0"><div><p className="text-sm font-bold">{item.description}</p><p className="mt-1 text-xs text-[#65728A]">{item.quantity} × {formatMoney(item.unitPricePaise)} · {item.taxRateBps / 100}% tax</p></div><strong className="text-sm">{formatMoney(item.lineTotalPaise)}</strong></li>)}</ul><dl className="ml-auto mt-4 max-w-sm space-y-2 border-t border-[#E5EBF3] pt-4 text-sm"><div className="flex justify-between gap-4"><dt className="text-[#65728A]">Subtotal</dt><dd>{formatMoney(revision.subtotalPaise)}</dd></div><div className="flex justify-between gap-4"><dt className="text-[#65728A]">Discount</dt><dd>−{formatMoney(revision.discountPaise)}</dd></div><div className="flex justify-between gap-4"><dt className="text-[#65728A]">Tax</dt><dd>{formatMoney(revision.taxPaise)}</dd></div><div className="flex justify-between gap-4 border-t border-[#E5EBF3] pt-2 font-bold"><dt>Total</dt><dd>{formatMoney(revision.totalPaise)}</dd></div></dl>{revision.terms ? <p className="mt-5 rounded-2xl bg-[#F7F9FC] p-3 text-xs leading-5 text-[#59667D]">{revision.terms}</p> : null}</div>;
}

function QuoteSkeleton() {
  return <div className="page-shell py-12" aria-label="Loading quotation request" aria-busy="true"><div className="skeleton h-48 rounded-[2rem]" /><div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"><div className="skeleton h-[560px] rounded-3xl" /><div className="skeleton h-96 rounded-3xl" /></div></div>;
}
