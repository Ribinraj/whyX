"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CircleAlert, FileText, RotateCw } from "lucide-react";
import { Button, Panel, Skeleton } from "@/components/ui/primitives";
import {
  fetchPrivateOperationsMedia,
  type OperationsMediaAsset,
} from "@/lib/operations-detail-api";

export function formatPaise(value: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: value % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
}

export function formatDate(value: string | null, dateOnly = false): string {
  if (!value) return "Not recorded";
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "Not recorded";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    ...(dateOnly ? {} : { timeStyle: "short" as const }),
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export function labelStatus(value: string): string {
  return value.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not recorded";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(displayValue).join(", ");
  return Object.entries(asRecord(value))
    .map(([key, item]) => `${labelStatus(key)}: ${displayValue(item)}`)
    .join(" · ");
}

export function DetailLoading({ label }: { label: string }) {
  return (
    <div className="space-y-6" role="status" aria-label={label}>
      <Skeleton className="h-9 w-72" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-[34rem] w-full" />
        <Skeleton className="h-[28rem] w-full" />
      </div>
    </div>
  );
}

export function DetailFailure({
  title,
  message,
  retry,
}: {
  title: string;
  message: string;
  retry: () => void;
}) {
  return (
    <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
      <div className="max-w-md" role="alert">
        <CircleAlert className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-extrabold text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
        <Button className="mt-5" onClick={retry} icon={<RotateCw className="h-4 w-4" aria-hidden="true" />}>
          Retry
        </Button>
      </div>
    </Panel>
  );
}

export function PermissionFailure({ resource }: { resource: string }) {
  return (
    <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
      <div role="alert">
        <CircleAlert className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-extrabold text-ink">Permission required</h1>
        <p className="mt-2 text-sm text-slate-600">Your role cannot read this {resource}.</p>
      </div>
    </Panel>
  );
}

export function Section({ title, action, children, className = "" }: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Panel className={`p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-extrabold text-ink">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </Panel>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">{children}</p>;
}

export function PrivateOperationsMedia({
  asset,
  token,
  label,
}: {
  asset: OperationsMediaAsset;
  token: string;
  label: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const [objectUrl, setObjectUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let url = "";
    setLoading(true);
    setError("");
    setObjectUrl("");
    void fetchPrivateOperationsMedia(asset, token, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setObjectUrl(url);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setError(caught instanceof Error ? caught.message : "The private proof could not be loaded.");
        }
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
            <Button className="mt-3" size="sm" variant="secondary" onClick={() => setAttempt((value) => value + 1)}>
              Retry proof
            </Button>
          </div>
        ) : null}
        {!loading && objectUrl && asset.mediaType === "IMAGE" ? (
          // Authenticated bytes are held in an in-memory object URL only.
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
        <span>{asset.mimeType}</span><span>{Math.max(1, Math.round(asset.sizeBytes / 1024))} KB</span>
      </div>
    </article>
  );
}
