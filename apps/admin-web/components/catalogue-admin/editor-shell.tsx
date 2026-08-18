"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, CircleAlert, RotateCw } from "lucide-react";
import { Button, Panel, Skeleton } from "@/components/ui/primitives";

export function EditorBackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {children}
    </Link>
  );
}

export function EditorLoading({ label }: { label: string }) {
  return (
    <div className="space-y-5" aria-label={label} role="status">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-[36rem] w-full" />
    </div>
  );
}

export function EditorError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
      <div className="max-w-md" role="alert">
        <CircleAlert className="mx-auto h-9 w-9 text-red-600" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-extrabold text-ink">Live record unavailable</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
        <Button className="mt-5" variant="secondary" icon={<RotateCw className="h-4 w-4" aria-hidden="true" />} onClick={onRetry}>
          Retry live API
        </Button>
      </div>
    </Panel>
  );
}

export function InlineError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-5 text-red-800" role="alert">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {message}
    </div>
  );
}

export function EditorTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: T; label: string }>;
  active: T;
  onChange: (tab: T) => void;
}) {
  return (
    <div role="tablist" aria-label="Editor sections" className="flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-panel">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={`min-h-10 shrink-0 cursor-pointer rounded-xl px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
            active === tab.id ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function EditorSection({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-lg font-extrabold tracking-[-0.025em] text-ink">{title}</h2>
          {description ? <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p> : null}
        </div>
        {actions}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </Panel>
  );
}
