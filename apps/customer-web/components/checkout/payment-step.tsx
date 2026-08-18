"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Home,
  QrCode,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  WalletCards,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type {
  CheckoutIntent,
  CheckoutPaymentMethod,
  DevelopmentPaymentInstrument,
  DevelopmentPaymentReceipt,
} from "@/lib/types";

const DEMO_CARD_NUMBER = "4242424242424242";
const DEMO_CARD_EXPIRY = "12/30";
const DEMO_CARD_CVV = "123";
const DEMO_UPI_ID = "demo.customer@upi";
const upiApps = ["BHIM", "Google Pay", "PhonePe"] as const;

type CardField = "cardName" | "cardNumber" | "cardExpiry" | "cardCvv";
type PaymentErrors = Partial<Record<CardField | "qrConfirmed" | "upiId", string>>;

export function developmentPaymentLabel(instrument: DevelopmentPaymentInstrument): string {
  if (instrument === "CARD") return "Demo Card / Debit card";
  if (instrument === "UPI_QR") return "Demo UPI QR";
  return "Demo UPI app";
}

function formatCardNumber(value: string): string {
  return value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}

function cardErrors(input: {
  cardName: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
}): PaymentErrors {
  const errors: PaymentErrors = {};
  if (input.cardName.trim().length < 2) errors.cardName = "Enter the demonstration cardholder name.";
  if (input.cardNumber.replace(/\D/g, "") !== DEMO_CARD_NUMBER) {
    errors.cardNumber = "Use the displayed demonstration card number; do not enter a real card.";
  }
  if (input.cardExpiry.trim() !== DEMO_CARD_EXPIRY) errors.cardExpiry = "Use the demonstration expiry 12/30.";
  if (input.cardCvv.trim() !== DEMO_CARD_CVV) errors.cardCvv = "Use the demonstration security code 123.";
  return errors;
}

function DemoBadge() {
  return <span className="rounded-full bg-signal px-2.5 py-1 font-body text-[0.58rem] font-extrabold tracking-[0.12em] text-ink">DEVELOPMENT DEMO</span>;
}

export function PaymentStep({
  value,
  instrument,
  totalPaise,
  setValue,
  setInstrument,
  onBack,
  onContinue,
}: {
  value: CheckoutPaymentMethod;
  instrument: DevelopmentPaymentInstrument;
  totalPaise: number;
  setValue: (value: CheckoutPaymentMethod) => void;
  setInstrument: (value: DevelopmentPaymentInstrument) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const development = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_APP_ENV === "development";
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [qrConfirmed, setQrConfirmed] = useState(false);
  const [upiApp, setUpiApp] = useState<(typeof upiApps)[number]>("BHIM");
  const [upiId, setUpiId] = useState("");
  const [errors, setErrors] = useState<PaymentErrors>({});

  const chooseDemo = (next: DevelopmentPaymentInstrument) => {
    setValue("DEVELOPMENT_PROVIDER");
    setInstrument(next);
    setErrors({});
  };

  const validateCardField = (field: CardField) => {
    const next = cardErrors({ cardName, cardNumber, cardExpiry, cardCvv });
    setErrors((current) => ({ ...current, [field]: next[field] }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value === "PAY_ON_SERVICE") {
      setErrors({});
      onContinue();
      return;
    }
    if (!development) {
      setErrors({ upiId: "Demo payment is unavailable outside development." });
      return;
    }
    if (instrument === "CARD") {
      const next = cardErrors({ cardName, cardNumber, cardExpiry, cardCvv });
      setErrors(next);
      if (Object.keys(next).length) return;
    }
    if (instrument === "UPI_QR" && !qrConfirmed) {
      setErrors({ qrConfirmed: "Confirm that you reviewed the non-payable demonstration QR." });
      return;
    }
    if (instrument === "UPI_APP" && upiId.trim().toLowerCase() !== DEMO_UPI_ID) {
      setErrors({ upiId: "Use demo.customer@upi; do not enter a real UPI ID." });
      return;
    }
    setErrors({});
    onContinue();
  };

  return (
    <form onSubmit={submit} noValidate>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><WalletCards aria-hidden="true" className="h-5 w-5" /></span>
      <h2 className="display-title mt-5 text-2xl">Choose how to settle the service.</h2>
      <p className="mt-2 text-sm leading-6 text-[#5A667D]">Production checkout never collects payment details without a configured provider. Development methods below accept only the displayed test values.</p>

      <fieldset className="mt-6">
        <legend className="sr-only">Payment method</legend>
        <PaymentChoice
          checked={value === "PAY_ON_SERVICE"}
          name="checkout-payment"
          onChange={() => { setValue("PAY_ON_SERVICE"); setErrors({}); }}
          icon={Home}
          title="Pay after service"
          copy="The approved amount remains due until the service is completed and collected."
        />

        {development ? (
          <div className="mt-4 rounded-3xl border border-[#BFD2EF] bg-[#F5F9FF] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-sm font-bold text-ink">Demo online payment</p><p className="mt-1 text-xs leading-5 text-[#5E6B82]">No money moves and no card or UPI input leaves this browser.</p></div>
              <DemoBadge />
            </div>
            <fieldset className="mt-4">
              <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#64728A]">Choose a demo experience</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <DemoInstrumentChoice checked={value === "DEVELOPMENT_PROVIDER" && instrument === "CARD"} onChange={() => chooseDemo("CARD")} icon={CreditCard} label="Card / Debit card" />
                <DemoInstrumentChoice checked={value === "DEVELOPMENT_PROVIDER" && instrument === "UPI_QR"} onChange={() => chooseDemo("UPI_QR")} icon={QrCode} label="UPI QR" />
                <DemoInstrumentChoice checked={value === "DEVELOPMENT_PROVIDER" && instrument === "UPI_APP"} onChange={() => chooseDemo("UPI_APP")} icon={Smartphone} label="UPI app" />
              </div>
            </fieldset>

            {value === "DEVELOPMENT_PROVIDER" && instrument === "CARD" ? (
              <div className="mt-5 rounded-2xl border border-[#D5DFEC] bg-white p-4">
                <div className="flex items-start gap-3 rounded-xl bg-[#FFF8EE] p-3 text-xs leading-5 text-[#70451D]"><ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /><p>Use only the sample values shown in the placeholders. Inputs are held in component memory only, then discarded before review.</p></div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <DemoInput id="demo-card-name" label="Demo cardholder" placeholder="Demo Customer" value={cardName} error={errors.cardName} onChange={setCardName} onBlur={() => validateCardField("cardName")} />
                  <DemoInput id="demo-card-number" label="Demo card number" placeholder="4242 4242 4242 4242" value={cardNumber} error={errors.cardNumber} inputMode="numeric" maxLength={19} onChange={(next) => setCardNumber(formatCardNumber(next))} onBlur={() => validateCardField("cardNumber")} />
                  <DemoInput id="demo-card-expiry" label="Demo expiry" placeholder="12/30" value={cardExpiry} error={errors.cardExpiry} inputMode="numeric" maxLength={5} onChange={setCardExpiry} onBlur={() => validateCardField("cardExpiry")} />
                  <DemoInput id="demo-card-cvv" label="Demo security code" placeholder="123" value={cardCvv} error={errors.cardCvv} inputMode="numeric" maxLength={3} onChange={(next) => setCardCvv(next.replace(/\D/g, ""))} onBlur={() => validateCardField("cardCvv")} />
                </div>
              </div>
            ) : null}

            {value === "DEVELOPMENT_PROVIDER" && instrument === "UPI_QR" ? (
              <div className="mt-5 grid gap-5 rounded-2xl border border-[#D5DFEC] bg-white p-4 sm:grid-cols-[160px_1fr] sm:items-center">
                <DemoQr />
                <div><p className="font-display text-lg font-bold">Demo QR for {formatMoney(totalPaise)}</p><p className="mt-2 text-xs leading-5 text-[#5E6B82]">This pattern is intentionally non-scannable and cannot receive money. The API records only an explicit development capture after final review.</p><label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[#D8E1ED] p-3 text-sm font-semibold"><input type="checkbox" checked={qrConfirmed} onChange={(event) => { setQrConfirmed(event.target.checked); setErrors({}); }} aria-describedby={errors.qrConfirmed ? "demo-qr-error" : undefined} className="mt-0.5 h-4 w-4 accent-[#0153D6]" /><span>I reviewed the non-payable demo QR.</span></label>{errors.qrConfirmed ? <p id="demo-qr-error" role="alert" className="mt-2 text-xs font-semibold text-[#9D241A]">{errors.qrConfirmed}</p> : null}</div>
              </div>
            ) : null}

            {value === "DEVELOPMENT_PROVIDER" && instrument === "UPI_APP" ? (
              <div className="mt-5 rounded-2xl border border-[#D5DFEC] bg-white p-4">
                <fieldset><legend className="text-sm font-bold">Demo UPI app</legend><div className="mt-3 flex flex-wrap gap-2">{upiApps.map((app) => <label key={app} className={cn("cursor-pointer rounded-full border px-4 py-2 text-xs font-bold transition motion-reduce:transition-none", upiApp === app ? "border-brand bg-[#EEF5FF] text-brand" : "border-[#CFD9E7] hover:border-[#9EB4D3]")}><input type="radio" name="demo-upi-app" value={app} checked={upiApp === app} onChange={() => setUpiApp(app)} className="sr-only" />{app}</label>)}</div></fieldset>
                <div className="mt-4"><DemoInput id="demo-upi-id" label="Demo UPI ID" placeholder="demo.customer@upi" value={upiId} error={errors.upiId} onChange={setUpiId} onBlur={() => setErrors((current) => ({ ...current, upiId: upiId.trim().toLowerCase() === DEMO_UPI_ID ? undefined : "Use demo.customer@upi; do not enter a real UPI ID." }))} /></div>
                <p className="mt-3 text-xs leading-5 text-[#5E6B82]">WhyX does not launch or impersonate the selected app. The choice is presentation-only for this development flow.</p>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#D6DFEB] bg-[#F7F9FC] p-4 text-sm leading-6 text-[#5A667D]"><ShieldCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-brand" /><p>Online payment is unavailable until a production provider is configured. Pay after service remains available.</p></div>
        )}
      </fieldset>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
        <Button type="button" variant="outline" onClick={onBack}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back</Button>
        <Button type="submit">Review booking <ArrowRight aria-hidden="true" className="h-4 w-4" /></Button>
      </div>
    </form>
  );
}

function PaymentChoice({ checked, name, onChange, icon: Icon, title, copy }: { checked: boolean; name: string; onChange: () => void; icon: typeof Home; title: string; copy: string }) {
  return <label className={cn("flex min-h-20 cursor-pointer items-start gap-4 rounded-2xl border p-4 text-left transition motion-reduce:transition-none", checked ? "border-brand bg-[#EEF5FF]" : "border-[#D5DFEB] hover:border-[#A5B9D6]")}><input type="radio" name={name} value="PAY_ON_SERVICE" checked={checked} onChange={onChange} className="sr-only" /><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand shadow-sm"><Icon aria-hidden="true" className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="font-display font-bold">{title}</span><span className="mt-1 block text-xs leading-5 text-[#5E6B82]">{copy}</span></span><span aria-hidden="true" className={cn("mt-1 grid h-5 w-5 place-items-center rounded-full border", checked ? "border-brand bg-brand text-white" : "border-[#AAB8CA] bg-white")}>{checked ? <Check className="h-3 w-3" /> : null}</span></label>;
}

function DemoInstrumentChoice({ checked, onChange, icon: Icon, label }: { checked: boolean; onChange: () => void; icon: typeof CreditCard; label: string }) {
  return <label className={cn("flex min-h-24 cursor-pointer flex-col items-start justify-between rounded-2xl border bg-white p-3 transition motion-reduce:transition-none", checked ? "border-brand ring-2 ring-brand/10" : "border-[#D4DEEB] hover:border-[#9CB6DB]")}><input type="radio" name="development-instrument" value={label} checked={checked} onChange={onChange} className="sr-only" /><Icon aria-hidden="true" className="h-5 w-5 text-brand" /><span className="mt-3 text-xs font-bold leading-4 text-ink">{label}</span></label>;
}

function DemoInput({ id, label, placeholder, value, error, onChange, onBlur, inputMode, maxLength }: { id: string; label: string; placeholder: string; value: string; error?: string; onChange: (value: string) => void; onBlur: () => void; inputMode?: "numeric"; maxLength?: number }) {
  const errorId = `${id}-error`;
  return <div><label htmlFor={id} className="mb-2 block text-sm font-bold">{label}</label><input id={id} name={id} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} onBlur={onBlur} inputMode={inputMode} maxLength={maxLength} autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className={cn("input-shell", error ? "border-[#D92D20] focus:border-[#D92D20] focus:ring-[#D92D20]/10" : "")} />{error ? <p id={errorId} role="alert" className="mt-2 text-xs font-semibold leading-5 text-[#9D241A]">{error}</p> : null}</div>;
}

function DemoQr() {
  const pattern = [
    "111111100101111", "100000101001001", "101110100111101", "101110101101101", "101110100101101",
    "100000101001001", "111111101010111", "000000001110000", "110101111011101", "001011001100010",
    "111010111011111", "100110001010001", "101111101111101", "100010001000101", "111111101110111",
  ];
  return <div role="img" aria-label="Non-scannable demonstration UPI QR pattern" className="mx-auto grid h-40 w-40 grid-cols-[repeat(15,minmax(0,1fr))] overflow-hidden rounded-xl border-8 border-white bg-white shadow-[0_10px_28px_rgba(4,16,61,0.15)]">{pattern.flatMap((row, y) => row.split("").map((cell, x) => <span key={`${x}-${y}`} className={cell === "1" ? "bg-ink" : "bg-white"} />))}</div>;
}

export function DemoPaymentReceipt({ intent, receipt, instrument, onContinue }: { intent: CheckoutIntent; receipt: DevelopmentPaymentReceipt; instrument: DevelopmentPaymentInstrument; onContinue: () => void }) {
  return (
    <div className="page-shell py-10 sm:py-16">
      <section aria-labelledby="demo-receipt-title" className="mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-[#B9DEC9] bg-white shadow-float">
        <div role="status" aria-live="polite" className="bg-[#EFFAF4] p-6 text-center sm:p-10">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-success text-white shadow-[0_14px_35px_rgba(22,121,74,0.25)]"><CheckCircle2 aria-hidden="true" className="h-9 w-9" /></span>
          <div className="mt-6 flex justify-center"><DemoBadge /></div>
          <p className="eyebrow mt-4 text-success">API status: CAPTURED</p>
          <h1 id="demo-receipt-title" className="display-title mt-2 text-4xl sm:text-5xl">Demo payment received.</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#516858]">The development capture endpoint confirmed this test transaction. No real card, UPI account, or money was used.</p>
        </div>
        <dl className="grid gap-3 p-6 sm:grid-cols-2 sm:p-8">
          <ReceiptItem label="Booking" value={intent.bookingReference} />
          <ReceiptItem label="Demo method" value={developmentPaymentLabel(instrument)} />
          <ReceiptItem label="Amount" value={formatMoney(receipt.amountPaise)} />
          <ReceiptItem label="Payment reference" value={receipt.paymentReference} />
          <ReceiptItem label="Provider reference" value={receipt.providerTransactionId} />
          <ReceiptItem label="Confirmed" value={new Date(receipt.confirmedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} />
        </dl>
        <div className="border-t border-[#DEE6F0] p-5 sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-6"><p className="text-xs leading-5 text-[#5C6980]">Your order confirmation is separate and remains backed by the live booking record.</p><Button size="lg" className="mt-4 w-full sm:mt-0 sm:w-auto" onClick={onContinue}>Continue to order confirmation <ArrowRight aria-hidden="true" className="h-4 w-4" /></Button></div>
      </section>
    </div>
  );
}

function ReceiptItem({ label, value }: { label: string; value: string }) {
  return <div className="flex gap-3 rounded-2xl bg-canvas p-4"><ReceiptText aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><div className="min-w-0"><dt className="text-[0.65rem] font-bold uppercase tracking-[0.13em] text-[#718098]">{label}</dt><dd className="mt-1 break-words text-sm font-semibold leading-5 text-ink">{value}</dd></div></div>;
}
