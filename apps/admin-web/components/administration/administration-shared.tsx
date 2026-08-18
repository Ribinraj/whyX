import type { ReactNode } from "react";
import { CircleAlert, LockKeyhole, RefreshCw } from "lucide-react";
import { Button, Panel, Skeleton } from "@/components/ui/primitives";
import { cn, titleCase } from "@/lib/utils";

export function AdministrationDenied() {
  return (
    <Panel className="grid min-h-[28rem] place-items-center p-8 text-center">
      <div className="max-w-md">
        <LockKeyhole className="mx-auto h-9 w-9 text-red-600" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-extrabold text-ink">Super Admin access required</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Roles, permission assignments, system-user access, and media inventory are restricted to a live SUPER_ADMIN session.
        </p>
      </div>
    </Panel>
  );
}

export function AdministrationLoading({ label = "Loading live administration data…" }: { label?: string }) {
  return (
    <Panel className="p-5" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="rounded-2xl border border-slate-100 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-7 w-36" />
            <Skeleton className="mt-3 h-3 w-full" />
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function AdministrationUnavailable({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Panel className="grid min-h-[24rem] place-items-center p-8 text-center">
      <div className="max-w-md" role="alert">
        <CircleAlert className="mx-auto h-9 w-9 text-red-600" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-extrabold text-ink">Live administration data unavailable</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
        <Button className="mt-5" variant="secondary" icon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>
          Try again
        </Button>
      </div>
    </Panel>
  );
}

export function EmptyAdministrationState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="grid min-h-56 place-items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
      <div className="max-w-sm">
        <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-white text-slate-500 shadow-sm">{icon}</div>
        <h2 className="mt-3 text-base font-extrabold text-ink">{title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p>
      </div>
    </div>
  );
}

export function DataBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "brand";
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-[11px] font-bold",
        tone === "neutral" && "border-slate-200 bg-slate-50 text-slate-700",
        tone === "success" && "border-emerald-200 bg-emerald-50 text-emerald-700",
        tone === "warning" && "border-amber-200 bg-amber-50 text-amber-800",
        tone === "danger" && "border-red-200 bg-red-50 text-red-700",
        tone === "brand" && "border-brand-200 bg-brand-50 text-brand-700",
      )}
    >
      {children}
    </span>
  );
}

export function roleLabel(value: string) {
  return titleCase(value.replaceAll("_", " "));
}

export function formatAdminDate(value: string | null) {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
