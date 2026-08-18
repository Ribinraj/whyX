import type { ReactNode } from "react";
import type { ResourceRow } from "@/lib/types";
import { isRecord } from "@/lib/utils";

const sensitiveKey = /(password|secret|token|otp)/i;

function fieldLabel(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function dateValue(key: string, value: string): string | null {
  if (!/(At|Until|Start|End|Date)$/i.test(key)) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: value.includes("T") ? "short" : undefined,
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

function scalarValue(key: string, value: unknown): ReactNode {
  if (sensitiveKey.test(key)) return <span className="text-slate-500">Hidden for security</span>;
  if (value === null || value === undefined || value === "") return <span className="text-slate-400">Not set</span>;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" && /Paise$/i.test(key)) {
    const rupees = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value / 100);
    return (
      <span>
        {rupees} <span className="font-normal text-slate-500">({value.toLocaleString("en-IN")} paise)</span>
      </span>
    );
  }
  if (typeof value === "string") return dateValue(key, value) ?? value;
  return String(value);
}

function objectTitle(value: Record<string, unknown>, index: number): string {
  const label = value.name ?? value.reference ?? value.code ?? value.title;
  return label ? String(label) : `Item ${index + 1}`;
}

function DetailValue({ fieldKey, value, depth }: { fieldKey: string; value: unknown; depth: number }) {
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-slate-400">None</span>;
    if (value.every((item) => !isRecord(item) && !Array.isArray(item))) {
      return (
        <ul className="flex flex-wrap gap-2" aria-label={`${fieldLabel(fieldKey)} values`}>
          {value.map((item, index) => (
            <li key={`${String(item)}-${index}`} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-sm text-slate-700">
              {scalarValue(fieldKey, item)}
            </li>
          ))}
        </ul>
      );
    }
    return (
      <div className="space-y-3">
        {value.map((item, index) => (
          <section key={isRecord(item) && item.id ? String(item.id) : index} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <h4 className="text-sm font-bold text-ink">{isRecord(item) ? objectTitle(item, index) : `Item ${index + 1}`}</h4>
            <div className="mt-3">
              {isRecord(item) ? <DetailObject value={item} depth={depth + 1} /> : <DetailValue fieldKey={fieldKey} value={item} depth={depth + 1} />}
            </div>
          </section>
        ))}
      </div>
    );
  }
  if (isRecord(value)) {
    if (Object.keys(value).length === 0) return <span className="text-slate-400">None</span>;
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <DetailObject value={value} depth={depth + 1} />
      </div>
    );
  }
  return <>{scalarValue(fieldKey, value)}</>;
}

function DetailObject({ value, depth = 0 }: { value: Record<string, unknown>; depth?: number }) {
  const entries = Object.entries(value).filter(([, fieldValue]) => fieldValue !== undefined);
  return (
    <dl className={depth === 0 ? "grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2" : "grid grid-cols-1 gap-3 sm:grid-cols-2"}>
      {entries.map(([key, fieldValue]) => {
        const nested = Array.isArray(fieldValue) || isRecord(fieldValue);
        return (
          <div key={key} className={nested ? "border-b border-slate-200 pb-4 sm:col-span-2" : "border-b border-slate-200 pb-3"}>
            <dt className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{fieldLabel(key)}</dt>
            <dd className="mt-1.5 break-words text-sm font-semibold leading-6 text-slate-800">
              <DetailValue fieldKey={key} value={fieldValue} depth={depth} />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function ResourceDetail({ row }: { row: ResourceRow }) {
  return <DetailObject value={row} />;
}
