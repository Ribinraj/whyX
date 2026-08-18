"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  FileImage,
  FileText,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  RotateCw,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { QuotationForm } from "@/components/quotes/quotation-form";
import { Button, Panel, Skeleton, StatusBadge, TextareaField } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import {
  beginQuoteReview,
  fetchPrivateQuoteMedia,
  getQuoteDetail,
  requestQuoteInformation,
  sendQuotation,
  type CreateQuotationPayload,
  type QuoteDetail,
  type QuoteMediaAsset,
  type QuotationRevision,
} from "@/lib/quote-api";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function formatPaise(value: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: value % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function answerText(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not provided";
  if (Array.isArray(value)) return value.map(answerText).filter((item) => item !== "Not provided").join(", ") || "Not provided";
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => `${key.replaceAll("_", " ")}: ${answerText(entry)}`);
    return entries.join(" · ") || "Not provided";
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function addressLines(snapshot: unknown): string[] {
  const address = record(snapshot);
  const first = [text(address.houseBuilding), text(address.street)].filter(Boolean).join(", ");
  const second = [text(address.landmark), text(address.locality)].filter(Boolean).join(", ");
  const third = [text(address.city), text(address.state), text(address.pincode)].filter(Boolean).join(" · ");
  return [first, second, third].filter(Boolean);
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading quote request" role="status">
      <Skeleton className="h-8 w-72" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-[34rem] w-full" />
        <Skeleton className="h-[28rem] w-full" />
      </div>
    </div>
  );
}

function PrivateMediaCard({ asset, token, label }: { asset: QuoteMediaAsset; token: string; label: string }) {
  const [attempt, setAttempt] = useState(0);
  const [objectUrl, setObjectUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let url = "";
    setLoading(true);
    setError("");
    void fetchPrivateQuoteMedia(asset, token, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setObjectUrl(url);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(caught instanceof Error ? caught.message : "Evidence could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [asset, attempt, token]);

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="grid min-h-44 place-items-center bg-slate-50">
        {loading ? <Skeleton className="h-24 w-32" /> : null}
        {!loading && error ? (
          <div className="max-w-xs p-4 text-center" role="alert">
            <CircleAlert className="mx-auto h-5 w-5 text-red-600" aria-hidden="true" />
            <p className="mt-2 text-xs leading-5 text-red-800">{error}</p>
            <Button className="mt-3" size="sm" variant="secondary" onClick={() => setAttempt((value) => value + 1)} icon={<RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}>Retry file</Button>
          </div>
        ) : null}
        {!loading && objectUrl && asset.mediaType === "IMAGE" ? (
          // The source is an in-memory object URL created from an authenticated fetch.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={objectUrl} alt={label} loading="lazy" className="max-h-72 w-full object-contain" />
        ) : null}
        {!loading && objectUrl && asset.mediaType !== "IMAGE" ? (
          <a href={objectUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-bold text-ink transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
            <FileText className="h-4 w-4 text-brand-500" aria-hidden="true" />Open private {asset.extension.toUpperCase()}
          </a>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-slate-500">
        <span>{asset.mimeType}</span>
        <span>{Math.max(1, Math.round(asset.sizeBytes / 1024))} KB</span>
      </div>
    </article>
  );
}

function RequestInformationForm({ submitting, onSubmit }: { submitting: boolean; onSubmit: (message: string) => Promise<void> }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) {
      setError("Describe the exact information the customer needs to provide.");
      return;
    }
    setError("");
    await onSubmit(message.trim());
    setMessage("");
  }

  return (
    <form onSubmit={submit} noValidate>
      <TextareaField
        id="request-information-message"
        label="Information required"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        maxLength={4000}
        placeholder="Ask one clear, actionable question."
        error={error}
        required
      />
      <Button className="mt-3" type="submit" loading={submitting} icon={<MessageSquareText className="h-4 w-4" aria-hidden="true" />}>Send request</Button>
    </form>
  );
}

function Revision({ revision, current }: { revision: QuotationRevision; current: boolean }) {
  return (
    <details className="rounded-2xl border border-slate-200 bg-white" open={current}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500">
        <div>
          <p className="text-sm font-extrabold text-ink">Revision {revision.revisionNumber}{current ? " · Current" : ""}</p>
          <p className="mt-1 text-xs text-slate-500">{formatDate(revision.createdAt)} · {revision.createdBy.name}</p>
        </div>
        <p className="text-lg font-extrabold text-ink">{formatPaise(revision.totalPaise, revision.currency)}</p>
      </summary>
      <div className="border-t border-slate-100 px-5 py-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="text-slate-500"><tr><th className="pb-3">Scope</th><th className="pb-3 text-right">Qty</th><th className="pb-3 text-right">Unit</th><th className="pb-3 text-right">Tax</th><th className="pb-3 text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {revision.items.map((item) => (
                <tr key={item.id}><td className="py-3 pr-4 font-semibold text-slate-800">{item.description}</td><td className="py-3 text-right">{item.quantity}</td><td className="py-3 text-right">{formatPaise(item.unitPricePaise)}</td><td className="py-3 text-right">{item.taxRateBps / 100}%</td><td className="py-3 text-right font-bold text-ink">{formatPaise(item.lineTotalPaise)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="ml-auto mt-4 grid max-w-sm grid-cols-2 gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs">
          <dt className="text-slate-500">Subtotal</dt><dd className="text-right font-semibold">{formatPaise(revision.subtotalPaise)}</dd>
          <dt className="text-slate-500">Discount</dt><dd className="text-right font-semibold">−{formatPaise(revision.discountPaise)}</dd>
          <dt className="text-slate-500">Tax</dt><dd className="text-right font-semibold">{formatPaise(revision.taxPaise)}</dd>
          <dt className="font-bold text-ink">Total</dt><dd className="text-right font-extrabold text-ink">{formatPaise(revision.totalPaise)}</dd>
        </dl>
        {revision.validUntil ? <p className="mt-4 text-xs text-slate-500">Valid until {formatDate(revision.validUntil)}</p> : null}
        {revision.terms ? <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-700">{revision.terms}</p> : null}
      </div>
    </details>
  );
}

export function QuoteDetailPage({ quoteId }: { quoteId: string }) {
  const { can, session } = useAuth();
  const token = session?.accessToken ?? "";
  const [quote, setQuote] = useState<QuoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState<"review" | "information" | "quotation" | "">("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async (signal?: AbortSignal, showSkeleton = false) => {
    if (!token) return;
    if (showSkeleton) setLoading(true);
    setError("");
    try {
      const result = await getQuoteDetail(quoteId, token, signal);
      setQuote(result);
    } catch (caught) {
      if (signal?.aborted) return;
      setError(caught instanceof ApiError ? caught.message : "The quote request could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [quoteId, token]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, true);
    return () => controller.abort();
  }, [load]);

  async function runAction(kind: "review" | "information" | "quotation", successMessage: string, operation: () => Promise<unknown>) {
    setAction(kind);
    setActionError("");
    setSuccess("");
    try {
      await operation();
      setSuccess(successMessage);
      await load();
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "The change could not be saved.");
    } finally {
      setAction("");
    }
  }

  if (!can("quotes.read")) {
    return <Panel className="grid min-h-[28rem] place-items-center p-8 text-center"><div><CircleAlert className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" /><h1 className="mt-4 text-xl font-extrabold text-ink">Permission required</h1><p className="mt-2 text-sm text-slate-600">Your role cannot read this quotation request.</p></div></Panel>;
  }
  if (loading && !quote) return <DetailSkeleton />;
  if (error && !quote) {
    return <Panel className="grid min-h-[28rem] place-items-center p-8 text-center"><div className="max-w-md" role="alert"><CircleAlert className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" /><h1 className="mt-4 text-xl font-extrabold text-ink">Quote request unavailable</h1><p className="mt-2 text-sm leading-6 text-slate-600">{error}</p><Button className="mt-5" onClick={() => void load(undefined, true)}>Retry</Button></div></Panel>;
  }
  if (!quote) return null;

  const address = record(quote.addressSnapshot);
  const serviceSnapshot = record(quote.serviceSnapshot);
  const canManage = can("quotes.manage");
  const canRequestInfo = ["SUBMITTED", "UNDER_REVIEW", "QUOTED"].includes(quote.status);
  const canQuote = ["UNDER_REVIEW", "MORE_INFO_REQUIRED", "QUOTED"].includes(quote.status);
  const revisions = quote.quotations.flatMap((quotation) => quotation.revisions.map((revision) => ({
    revision,
    current: quotation.currentRevision?.id === revision.id,
  }))).sort((left, right) => right.revision.revisionNumber - left.revision.revisionNumber);
  const sortedAnswers = [...quote.answers].sort((left, right) => left.field.sortOrder - right.field.sortOrder);

  return (
    <div className="space-y-6">
      <Link href="/quotes" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to quote requests
      </Link>

      <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-brand-600">{quote.reference}</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl">{text(serviceSnapshot.name) || quote.service.name}</h1>
            <p className="mt-2 text-sm text-slate-500">Submitted {formatDate(quote.createdAt)} · Updated {formatDate(quote.updatedAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={quote.status} />
            {canManage && quote.status === "SUBMITTED" ? (
              <Button loading={action === "review"} onClick={() => void runAction("review", "Review started.", () => beginQuoteReview(quote.id, token))} icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}>Begin review</Button>
            ) : null}
          </div>
        </div>
      </header>

      {success ? <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{success}</div> : null}
      {actionError ? <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{actionError}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0 space-y-6">
          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-3"><FileText className="h-5 w-5 text-brand-500" aria-hidden="true" /><div><p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500">Customer brief</p><h2 className="mt-1 text-xl font-extrabold text-ink">Custom answers</h2></div></div>
            <dl className="mt-5 divide-y divide-slate-100">
              {sortedAnswers.map((answer) => (
                <div key={answer.id} className="grid gap-2 py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
                  <dt className="text-sm font-bold text-slate-700">{answer.field.label}{answer.field.required ? <span className="ml-1 text-red-600" aria-label="required">*</span> : null}</dt>
                  <dd className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{answer.media.length ? `${answer.media.length} private ${answer.media.length === 1 ? "file" : "files"} attached` : answerText(answer.value)}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-3"><FileImage className="h-5 w-5 text-brand-500" aria-hidden="true" /><div><p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500">Private evidence</p><h2 className="mt-1 text-xl font-extrabold text-ink">Uploaded images and documents</h2></div></div>
            {quote.media.length ? <div className="mt-5 grid gap-4 sm:grid-cols-2">{quote.media.map((asset, index) => <PrivateMediaCard key={asset.id} asset={asset} token={token} label={`Customer evidence ${index + 1} for ${quote.reference}`} />)}</div> : <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">No uploaded evidence is attached to this request.</p>}
          </Panel>

          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-3"><MessageSquareText className="h-5 w-5 text-brand-500" aria-hidden="true" /><div><p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500">Conversation</p><h2 className="mt-1 text-xl font-extrabold text-ink">Information requests and replies</h2></div></div>
            {quote.messages.length ? <ol className="mt-5 space-y-4">{quote.messages.map((message) => <li key={message.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-ink">{message.actor.name}<span className="ml-2 text-xs font-medium text-slate-400">{message.actorType === "CUSTOMER" ? "Customer" : "WhyX"}</span></p><time className="text-xs text-slate-500">{formatDate(message.createdAt)}</time></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{message.message}</p>{message.media.length ? <p className="mt-3 text-xs font-semibold text-brand-700">{message.media.length} private attachment{message.media.length === 1 ? "" : "s"}</p> : null}</li>)}</ol> : <p className="mt-5 text-sm text-slate-500">No follow-up messages yet.</p>}
          </Panel>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Panel className="p-5">
            <div className="flex items-center gap-2"><UserRound className="h-4 w-4 text-brand-500" aria-hidden="true" /><h2 className="text-base font-extrabold text-ink">Customer</h2></div>
            <p className="mt-4 text-base font-bold text-ink">{quote.customer.name}</p>
            <a href={`tel:${quote.customer.mobile}`} className="mt-3 flex min-h-10 items-center gap-2 rounded-lg text-sm text-slate-700 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><Phone className="h-4 w-4" aria-hidden="true" />{quote.customer.mobile}</a>
            {quote.customer.email ? <a href={`mailto:${quote.customer.email}`} className="flex min-h-10 items-center gap-2 break-all rounded-lg text-sm text-slate-700 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><Mail className="h-4 w-4 shrink-0" aria-hidden="true" />{quote.customer.email}</a> : null}
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-500" aria-hidden="true" /><h2 className="text-base font-extrabold text-ink">Service address</h2></div>
            <p className="mt-4 text-sm font-bold text-ink">{text(address.label) || "Service address"}</p>
            <address className="mt-2 space-y-1 text-sm not-italic leading-5 text-slate-600">{addressLines(quote.addressSnapshot).map((line) => <p key={line}>{line}</p>)}</address>
            {text(address.recipientName) ? <p className="mt-4 text-xs text-slate-500">Recipient: {text(address.recipientName)} · {text(address.mobile)}</p> : null}
          </Panel>

          <Panel className="p-5">
            <h2 className="text-base font-extrabold text-ink">Status history</h2>
            <ol className="mt-4 space-y-4 border-l border-slate-200 pl-4">
              {quote.statusHistory.map((event) => <li key={event.id} className="relative"><span className="absolute -left-[1.2rem] top-1.5 h-2 w-2 rounded-full bg-brand-500 ring-4 ring-white" aria-hidden="true" /><p className="text-xs font-bold text-slate-800">{event.toStatus.replaceAll("_", " ")}</p><p className="mt-1 text-[11px] leading-4 text-slate-500">{formatDate(event.createdAt)} · {event.actor.name}</p>{event.reason ? <p className="mt-1 text-xs leading-5 text-slate-600">{event.reason}</p> : null}</li>)}
            </ol>
          </Panel>

          {quote.serviceRequests.length ? <Panel className="p-5"><h2 className="text-base font-extrabold text-ink">Linked booking</h2>{quote.serviceRequests.map((booking) => <Link key={booking.id} href={`/bookings/${booking.id}`} className="mt-3 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 text-sm font-bold text-ink transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"><span>{booking.reference}<span className="mt-0.5 block text-[10px] font-medium text-slate-500">{booking.status.replaceAll("_", " ")}</span></span><ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>)}</Panel> : null}

          {canManage && canRequestInfo ? <Panel className="p-5"><h2 className="text-base font-extrabold text-ink">Request more information</h2><p className="mt-2 text-xs leading-5 text-slate-500">The question is appended to the customer timeline and moves the request to information required.</p><div className="mt-4"><RequestInformationForm submitting={action === "information"} onSubmit={(message) => runAction("information", "Information request sent.", () => requestQuoteInformation(quote.id, message, token))} /></div></Panel> : null}
        </aside>
      </div>

      <Panel className="p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500">Commercial history</p><h2 className="mt-1 text-xl font-extrabold text-ink">Quotation revisions</h2></div><p className="text-xs text-slate-500">{revisions.length} immutable revision{revisions.length === 1 ? "" : "s"}</p></div>
        {revisions.length ? <div className="mt-5 space-y-3">{revisions.map(({ revision, current }) => <Revision key={revision.id} revision={revision} current={current} />)}</div> : <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">No quotation has been sent yet.</p>}
      </Panel>

      {canManage && canQuote ? (
        <Panel className="p-5 sm:p-6">
          <div className="max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.1em] text-brand-600">Prepare quotation</p><h2 className="mt-1 text-2xl font-extrabold text-ink">Build an itemised customer revision</h2><p className="mt-2 text-sm leading-6 text-slate-600">Use rupees for operator input. The client converts exact decimal values to integer paise; the API validates and recalculates all authoritative totals.</p></div>
          <div className="mt-6"><QuotationForm serviceName={quote.service.name} submitting={action === "quotation"} onSend={(payload: CreateQuotationPayload) => runAction("quotation", "Quotation sent and the request refreshed.", () => sendQuotation(quote.id, payload, token))} /></div>
        </Panel>
      ) : canManage && quote.status === "SUBMITTED" ? <Panel className="p-5 text-sm text-slate-600">Begin review before preparing the quotation.</Panel> : null}
    </div>
  );
}
