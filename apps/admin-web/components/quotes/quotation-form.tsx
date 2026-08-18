"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CircleAlert, Plus, Send, Trash2 } from "lucide-react";
import { Button, TextareaField, TextField } from "@/components/ui/primitives";
import {
  endOfIstDay,
  percentToBasisPoints,
  rupeesToPaise,
  type CreateQuotationPayload,
} from "@/lib/quote-api";

interface DraftLine {
  id: number;
  description: string;
  quantity: string;
  unitPriceRupees: string;
  taxPercent: string;
}

let nextLineId = 1;

function newLine(description = ""): DraftLine {
  return {
    id: nextLineId++,
    description,
    quantity: "1",
    unitPriceRupees: "",
    taxPercent: "18",
  };
}

function formatPaise(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: value % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
}

function validateLines(lines: DraftLine[]): CreateQuotationPayload["items"] | null {
  const items = lines.map((line) => {
    const quantity = Number(line.quantity);
    const unitPricePaise = rupeesToPaise(line.unitPriceRupees);
    const taxRateBps = percentToBasisPoints(line.taxPercent);
    if (
      !line.description.trim() ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 100 ||
      unitPricePaise === null ||
      taxRateBps === null
    ) return null;
    return { description: line.description.trim(), quantity, unitPricePaise, taxRateBps };
  });
  return items.every((item): item is NonNullable<typeof item> => item !== null) ? items : null;
}

export function QuotationForm({
  serviceName,
  submitting,
  onSend,
}: {
  serviceName: string;
  submitting: boolean;
  onSend: (payload: CreateQuotationPayload) => Promise<void>;
}) {
  const [lines, setLines] = useState<DraftLine[]>(() => [newLine(serviceName)]);
  const [discountRupees, setDiscountRupees] = useState("0");
  const [validUntil, setValidUntil] = useState("");
  const [terms, setTerms] = useState("");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<CreateQuotationPayload | null>(null);

  const preview = useMemo(() => {
    const items = validateLines(lines);
    const discountPaise = rupeesToPaise(discountRupees);
    if (!items || discountPaise === null) return null;
    const calculated = items.map((item) => {
      const subtotal = item.quantity * item.unitPricePaise;
      const tax = Math.round((subtotal * item.taxRateBps) / 10_000);
      return { subtotal, tax };
    });
    const subtotalPaise = calculated.reduce((sum, item) => sum + item.subtotal, 0);
    const appliedDiscount = Math.min(discountPaise, subtotalPaise);
    const taxPaise = calculated.reduce((sum, item) => sum + item.tax, 0);
    return {
      items,
      subtotalPaise,
      discountPaise: appliedDiscount,
      taxPaise,
      totalPaise: subtotalPaise - appliedDiscount + taxPaise,
    };
  }, [discountRupees, lines]);

  function updateLine(id: number, key: keyof Omit<DraftLine, "id">, value: string) {
    setLines((current) => current.map((line) => (line.id === id ? { ...line, [key]: value } : line)));
    setConfirmation(null);
    setError("");
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const expiry = endOfIstDay(validUntil);
    if (!preview) {
      setError("Complete every line with a description, quantity, valid rupee amount and tax rate from 0% to 100%.");
      return;
    }
    if (!expiry || new Date(expiry).getTime() <= Date.now()) {
      setError("Choose a valid future expiry date.");
      return;
    }
    if (!terms.trim()) {
      setError("Add the scope, exclusions and warranty terms before sending.");
      return;
    }
    if (preview.totalPaise > 2_000_000_000) {
      setError("The quotation total is outside the supported amount range.");
      return;
    }
    setError("");
    setConfirmation({
      items: preview.items,
      discountPaise: preview.discountPaise,
      terms: terms.trim(),
      validUntil: expiry,
    });
  }

  return (
    <form onSubmit={review} noValidate>
      <div className="space-y-4">
        {lines.map((line, index) => (
          <fieldset key={line.id} className="rounded-2xl border border-slate-200 bg-slate-50/55 p-4">
            <legend className="px-2 text-xs font-extrabold uppercase tracking-[0.1em] text-slate-500">Line {index + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_8rem_12rem_9rem_auto] xl:items-end">
              <TextField
                id={`quote-line-${line.id}-description`}
                label="Scope description"
                value={line.description}
                onChange={(event) => updateLine(line.id, "description", event.target.value)}
                maxLength={255}
                required
              />
              <TextField
                id={`quote-line-${line.id}-quantity`}
                label="Quantity"
                type="number"
                min={1}
                max={100}
                step={1}
                value={line.quantity}
                onChange={(event) => updateLine(line.id, "quantity", event.target.value)}
                required
              />
              <TextField
                id={`quote-line-${line.id}-price`}
                label="Unit price (₹)"
                inputMode="decimal"
                value={line.unitPriceRupees}
                onChange={(event) => updateLine(line.id, "unitPriceRupees", event.target.value)}
                placeholder="0.00"
                required
              />
              <TextField
                id={`quote-line-${line.id}-tax`}
                label="Tax (%)"
                inputMode="decimal"
                value={line.taxPercent}
                onChange={(event) => updateLine(line.id, "taxPercent", event.target.value)}
                required
              />
              <Button
                variant="ghost"
                aria-label={`Remove quotation line ${index + 1}`}
                disabled={lines.length === 1}
                onClick={() => {
                  setLines((current) => current.filter((item) => item.id !== line.id));
                  setConfirmation(null);
                }}
                icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
              >
                Remove
              </Button>
            </div>
          </fieldset>
        ))}
      </div>

      <Button
        className="mt-4"
        variant="secondary"
        onClick={() => {
          setLines((current) => [...current, newLine()]);
          setConfirmation(null);
        }}
        icon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        Add line
      </Button>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <TextField
          id="quotation-discount"
          label="Discount (₹)"
          inputMode="decimal"
          value={discountRupees}
          onChange={(event) => {
            setDiscountRupees(event.target.value);
            setConfirmation(null);
          }}
          required
        />
        <TextField
          id="quotation-valid-until"
          label="Valid until"
          type="date"
          value={validUntil}
          onChange={(event) => {
            setValidUntil(event.target.value);
            setConfirmation(null);
          }}
          required
        />
        {preview ? (
          <div className="rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3" aria-live="polite">
            <p className="text-xs font-bold text-brand-700">Calculated total</p>
            <p className="mt-1 text-xl font-extrabold text-ink">{formatPaise(preview.totalPaise)}</p>
            <p className="mt-1 text-[11px] text-slate-500">Subtotal {formatPaise(preview.subtotalPaise)} · Tax {formatPaise(preview.taxPaise)}</p>
          </div>
        ) : null}
      </div>
      <div className="mt-5">
        <TextareaField
          id="quotation-terms"
          label="Scope, exclusions and warranty"
          value={terms}
          onChange={(event) => {
            setTerms(event.target.value);
            setConfirmation(null);
          }}
          maxLength={5000}
          required
        />
      </div>

      {error ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}
        </p>
      ) : null}

      {confirmation && preview ? (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4" role="region" aria-label="Confirm quotation">
          <p className="text-sm font-extrabold text-amber-950">Ready to send revision for {formatPaise(preview.totalPaise)}?</p>
          <p className="mt-1 text-xs leading-5 text-amber-900">This sends a new immutable revision to the customer. The API will recalculate every line and authoritative total.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              loading={submitting}
              onClick={() => void onSend(confirmation).then(() => setConfirmation(null))}
              icon={<Send className="h-4 w-4" aria-hidden="true" />}
            >
              Send quotation
            </Button>
            <Button variant="secondary" disabled={submitting} onClick={() => setConfirmation(null)}>Keep editing</Button>
          </div>
        </div>
      ) : (
        <Button className="mt-5" type="submit">Review quotation</Button>
      )}
    </form>
  );
}
