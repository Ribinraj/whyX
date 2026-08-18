"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CircleAlert, FileText, Search } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button, PageHeading, Panel, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { getQuoteList, type QuoteListItem, type QuoteRequestStatus } from "@/lib/quote-api";
import type { TableQuery } from "@/lib/types";

const quoteStatuses: QuoteRequestStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "MORE_INFO_REQUIRED",
  "QUOTED",
  "ACCEPTED",
  "REJECTED",
  "CLOSED",
];

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function formatPaise(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value / 100);
}

function currentTotal(quote: QuoteListItem): number | null {
  return quote.quotations.find((item) => item.currentRevision)?.currentRevision?.totalPaise ?? null;
}

export function QuoteListPage() {
  const { can, session } = useAuth();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<QuoteListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const query = useMemo<TableQuery>(
    () => ({
      page,
      pageSize: 20,
      search,
      sortBy: "createdAt",
      sortDirection: "desc",
      filters: (status ? { quoteStatus: status } : {}) as Record<string, string>,
    }),
    [page, search, status],
  );

  useEffect(() => {
    if (!session) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    void getQuoteList(query, session.accessToken, controller.signal)
      .then((result) => {
        setRows(result.rows);
        setTotal(result.meta.total);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setRows([]);
        setTotal(0);
        setError(caught instanceof ApiError ? caught.message : "Quote requests could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, refreshVersion, session]);

  if (!can("quotes.read")) {
    return (
      <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
        <div className="max-w-md">
          <CircleAlert className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-extrabold text-ink">Permission required</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Your role cannot read quotation requests.</p>
        </div>
      </Panel>
    );
  }

  const pageCount = Math.max(1, Math.ceil(total / query.pageSize));

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Quotations / Intake"
        title="Quote requests"
        description="Open the complete customer brief, inspect private evidence, follow the conversation and prepare an itemised quotation."
      />

      <Panel className="overflow-hidden">
        <form
          className="grid gap-3 border-b border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(String(new FormData(event.currentTarget).get("search") ?? "").trim());
          }}
          role="search"
        >
          <div>
            <label htmlFor="quote-search" className="mb-1.5 block text-xs font-bold text-slate-700">Search requests</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="quote-search"
                name="search"
                defaultValue={search}
                placeholder="Reference, customer, mobile or service"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>
          <div>
            <label htmlFor="quote-status" className="mb-1.5 block text-xs font-bold text-slate-700">Status</label>
            <select
              id="quote-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="min-h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
            >
              <option value="">All statuses</option>
              {quoteStatuses.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
            </select>
          </div>
          <Button type="submit">Search</Button>
        </form>

        {error ? (
          <div className="flex flex-col gap-3 border-b border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <p className="flex items-start gap-2 text-sm text-red-800"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}</p>
            <Button variant="secondary" size="sm" onClick={() => setRefreshVersion((value) => value + 1)}>Retry</Button>
          </div>
        ) : null}

        <div className="overflow-x-auto" aria-busy={loading}>
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-xs font-bold text-slate-500">
                <th className="px-5 py-4" scope="col">Request</th>
                <th className="px-5 py-4" scope="col">Customer</th>
                <th className="px-5 py-4" scope="col">Service</th>
                <th className="px-5 py-4" scope="col">Evidence</th>
                <th className="px-5 py-4" scope="col">Latest quotation</th>
                <th className="px-5 py-4" scope="col">Status</th>
                <th className="px-5 py-4"><span className="sr-only">Open request</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading
                ? Array.from({ length: 5 }, (_, index) => (
                    <tr key={index}>
                      {Array.from({ length: 7 }, (_, cell) => <td key={cell} className="px-5 py-5"><Skeleton className="h-4 w-24" /></td>)}
                    </tr>
                  ))
                : rows.map((quote) => {
                    const totalPaise = currentTotal(quote);
                    return (
                      <tr key={quote.id} className="group align-top transition hover:bg-brand-50/35">
                        <td className="px-5 py-5">
                          <Link href={`/quotes/${quote.id}`} className="font-mono text-xs font-bold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                            {quote.reference}
                          </Link>
                          <p className="mt-1.5 text-xs text-slate-500">{formatDate(quote.createdAt)}</p>
                        </td>
                        <td className="px-5 py-5">
                          <p className="text-sm font-bold text-ink">{quote.customer.name}</p>
                          <p className="mt-1 text-xs text-slate-500">{quote.customer.mobile}</p>
                        </td>
                        <td className="px-5 py-5">
                          <p className="text-sm font-semibold text-slate-800">{quote.service.name}</p>
                          <p className="mt-1 font-mono text-[10px] text-slate-400">{quote.service.code}</p>
                        </td>
                        <td className="px-5 py-5">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700"><FileText className="h-4 w-4 text-brand-500" aria-hidden="true" />{quote.attachmentCount} {quote.attachmentCount === 1 ? "file" : "files"}</span>
                        </td>
                        <td className="px-5 py-5 text-sm font-bold text-ink">{totalPaise === null ? "Not sent" : formatPaise(totalPaise)}</td>
                        <td className="px-5 py-5"><StatusBadge status={quote.status} /></td>
                        <td className="px-5 py-5 text-right">
                          <Link href={`/quotes/${quote.id}`} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-ink transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                            Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>

        {!loading && !error && rows.length === 0 ? (
          <div className="grid min-h-64 place-items-center p-8 text-center">
            <div className="max-w-sm">
              <FileText className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-4 text-base font-extrabold text-ink">No quote requests found</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">Clear the search or choose another status.</p>
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-4 border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
          <span>{total === 0 ? "0 requests" : `${(page - 1) * query.pageSize + 1}–${Math.min(page * query.pageSize, total)} of ${total}`}</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span aria-live="polite">Page {page} of {pageCount}</span>
            <Button variant="secondary" size="sm" disabled={page >= pageCount || loading} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
