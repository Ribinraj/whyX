"use client";

import { ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Clock3, CreditCard, Home, MapPin, ShieldCheck, WalletCards } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { OtpLogin } from "@/components/auth/otp-login";
import { useAuth } from "@/components/auth/auth-provider";
import { useCart } from "@/components/cart/cart-provider";
import { DemoPaymentReceipt, PaymentStep, developmentPaymentLabel } from "@/components/checkout/payment-step";
import { Button } from "@/components/ui/button";
import { captureDevelopmentPayment, checkServiceability, createCheckoutIntent, type CheckoutPayload } from "@/lib/api";
import { checkoutFingerprint, checkoutItemsFingerprint, type CheckoutSnapshot } from "@/lib/checkout-attempt";
import { formatMoney } from "@/lib/money";
import type { AddressInput, CheckoutIntent, CheckoutPaymentMethod, DevelopmentPaymentInstrument, DevelopmentPaymentReceipt as DevelopmentReceipt } from "@/lib/types";
import { cn } from "@/lib/cn";

type Step = "address" | "schedule" | "login" | "payment" | "review";
const steps: Array<{ key: Step; label: string }> = [{ key: "address", label: "Address" }, { key: "schedule", label: "Schedule" }, { key: "login", label: "Sign in" }, { key: "payment", label: "Payment" }, { key: "review", label: "Review" }];
const slots = ["08:00 – 10:00", "10:00 – 12:00", "12:00 – 14:00", "14:00 – 16:00", "16:00 – 18:00"];
const ATTEMPT_KEY = "whyx-checkout-idempotency-v1";
const PENDING_DEMO_KEY = "whyx-pending-demo-payment-v1";

interface StoredDemoAttempt {
  idempotencyKey: string;
  fingerprint: string;
  instrument: DevelopmentPaymentInstrument;
  intent: CheckoutIntent;
  snapshot: CheckoutSnapshot;
}

interface StoredAttemptKey {
  idempotencyKey: string;
  fingerprint: string;
}

function isCheckoutIntent(value: unknown): value is CheckoutIntent {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CheckoutIntent>;
  return typeof candidate.bookingId === "string"
    && typeof candidate.bookingReference === "string"
    && Number.isSafeInteger(candidate.totalPaise)
    && (candidate.totalPaise ?? -1) >= 0
    && typeof candidate.paymentId === "string"
    && typeof candidate.paymentReference === "string"
    && typeof candidate.paymentStatus === "string";
}

function readStoredDemoAttempt(): StoredDemoAttempt | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(PENDING_DEMO_KEY) ?? "null") as Partial<StoredDemoAttempt> | null;
    if (!parsed || typeof parsed.idempotencyKey !== "string" || parsed.idempotencyKey.length < 8 || typeof parsed.fingerprint !== "string" || !isCheckoutIntent(parsed.intent) || !parsed.snapshot) return null;
    if (parsed.instrument !== "CARD" && parsed.instrument !== "UPI_QR" && parsed.instrument !== "UPI_APP") return null;
    if (parsed.snapshot.paymentMethod !== "DEVELOPMENT_PROVIDER" || parsed.fingerprint !== checkoutFingerprint(parsed.snapshot)) return null;
    return parsed as StoredDemoAttempt;
  } catch {
    return null;
  }
}

function readStoredAttemptKey(): StoredAttemptKey | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(ATTEMPT_KEY) ?? "null") as Partial<StoredAttemptKey> | null;
    return parsed && typeof parsed.idempotencyKey === "string" && parsed.idempotencyKey.length >= 8 && typeof parsed.fingerprint === "string"
      ? parsed as StoredAttemptKey
      : null;
  } catch {
    return null;
  }
}

function clearStoredCheckoutAttempt(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(ATTEMPT_KEY);
  window.sessionStorage.removeItem(PENDING_DEMO_KEY);
}

function indiaDate(offsetDays = 0): string {
  const current = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(current);
}

export function CheckoutPage() {
  const router = useRouter();
  const { items, subtotalPaise, hydrated, clearCart } = useCart();
  const { profile } = useAuth();
  const [step, setStep] = useState<Step>("address");
  const [address, setAddress] = useState<AddressInput>({ label: "Home", recipientName: "", mobile: "", house: "", street: "", landmark: "", city: "Mysuru", state: "Karnataka", pincode: "570001" });
  const [scheduledDate, setScheduledDate] = useState(indiaDate(1));
  const [timeSlot, setTimeSlot] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("PAY_ON_SERVICE");
  const [developmentInstrument, setDevelopmentInstrument] = useState<DevelopmentPaymentInstrument>("CARD");
  const [pendingDemoCheckout, setPendingDemoCheckout] = useState<CheckoutIntent>();
  const [developmentReceipt, setDevelopmentReceipt] = useState<DevelopmentReceipt>();
  const [paymentPhase, setPaymentPhase] = useState<"idle" | "creating" | "capturing">("idle");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const idempotencyKey = useRef("");
  const idempotencyFingerprint = useRef("");
  const activeIndex = steps.findIndex((item) => item.key === step);
  const taxPaise = Math.round(subtotalPaise * 0.18);
  const totalPaise = subtotalPaise + taxPaise;
  const checkoutItems = useMemo(() => items.map((item) => ({ serviceId: item.serviceId, serviceSlug: item.serviceSlug, variantId: item.variantId, quantity: item.quantity, addonIds: item.addons.map((addon) => ({ addonId: addon.addonId, quantity: addon.quantity })) })), [items]);
  const currentItemsFingerprint = checkoutItemsFingerprint(checkoutItems);
  const addressText = useMemo(() => [address.house, address.street, address.landmark, address.city, address.state, address.pincode].filter(Boolean).join(", "), [address]);

  const currentIdempotencyKey = (fingerprint: string) => {
    if (idempotencyKey.current && idempotencyFingerprint.current === fingerprint) return idempotencyKey.current;
    const stored = readStoredAttemptKey();
    if (stored?.fingerprint === fingerprint) {
      idempotencyKey.current = stored.idempotencyKey;
      idempotencyFingerprint.current = fingerprint;
      return idempotencyKey.current;
    }
    clearStoredCheckoutAttempt();
    idempotencyKey.current = `web-checkout-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
    idempotencyFingerprint.current = fingerprint;
    if (typeof window !== "undefined") window.sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify({ idempotencyKey: idempotencyKey.current, fingerprint } satisfies StoredAttemptKey));
    return idempotencyKey.current;
  };

  useEffect(() => {
    if (!hydrated) return;
    if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_APP_ENV !== "development") {
      clearStoredCheckoutAttempt();
      return;
    }
    const stored = readStoredDemoAttempt();
    if (!stored) return;
    if (checkoutItemsFingerprint(stored.snapshot.items) !== currentItemsFingerprint) {
      clearStoredCheckoutAttempt();
      return;
    }
    idempotencyKey.current = stored.idempotencyKey;
    idempotencyFingerprint.current = stored.fingerprint;
    setAddress(stored.snapshot.address);
    setScheduledDate(stored.snapshot.scheduledDate);
    setTimeSlot(stored.snapshot.timeSlot);
    setPendingDemoCheckout(stored.intent);
    setDevelopmentInstrument(stored.instrument);
    setPaymentMethod("DEVELOPMENT_PROVIDER");
    setStep("review");
    setError(`Booking ${stored.intent.bookingReference} already exists with payment pending. Retry the same demo payment; a receipt will appear only after the API confirms CAPTURED.`);
  }, [currentItemsFingerprint, hydrated]);

  if (!hydrated) return <div className="page-shell py-12"><div className="skeleton h-10 w-48 rounded-lg" /><div className="skeleton mt-8 h-[460px] rounded-3xl" /></div>;
  if (developmentReceipt && pendingDemoCheckout) {
    return <DemoPaymentReceipt intent={pendingDemoCheckout} receipt={developmentReceipt} instrument={developmentInstrument} onContinue={() => { clearStoredCheckoutAttempt(); clearCart(); router.replace(`/checkout/confirmation?booking=${encodeURIComponent(pendingDemoCheckout.bookingId)}`); }} />;
  }
  if (!items.length) return <div className="page-shell py-16 text-center"><h1 className="display-title text-4xl">Your cart is empty</h1><p className="mt-3 text-sm text-[#5B6880]">Add a fixed-price service before starting checkout.</p><Button className="mt-6" onClick={() => router.push("/services")}>Browse services</Button></div>;

  const continueAddress = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!address.recipientName.trim() || !/^[6-9]\d{9}$/.test(address.mobile) || !address.house.trim() || !address.street.trim() || !/^\d{6}$/.test(address.pincode)) {
      setError("Complete the recipient, mobile, house, street and six-digit pincode fields.");
      return;
    }
    setBusy(true);
    try {
      const result = await checkServiceability(address.pincode);
      if (!result.data.serviceable) {
        setError("Service is currently unavailable for this pincode. Choose a supported Mysuru address.");
        return;
      }
      setStep("schedule");
    } finally { setBusy(false); }
  };

  const continueSchedule = (event: FormEvent) => {
    event.preventDefault();
    if (!scheduledDate || scheduledDate < indiaDate(1) || !timeSlot) { setError("Choose a future date and an available time window."); return; }
    setError("");
    setStep(profile ? "payment" : "login");
  };

  const placeBooking = async () => {
    setBusy(true);
    setError("");
    const snapshot: CheckoutSnapshot = {
      address,
      scheduledDate,
      timeSlot,
      paymentMethod,
      items: checkoutItems,
    };
    const fingerprint = checkoutFingerprint(snapshot);
    const storedPending = readStoredDemoAttempt();
    const reusablePending = pendingDemoCheckout
      && storedPending?.fingerprint === fingerprint
      && storedPending.intent.bookingId === pendingDemoCheckout.bookingId;
    if (reusablePending && storedPending) {
      idempotencyKey.current = storedPending.idempotencyKey;
      idempotencyFingerprint.current = fingerprint;
      if (typeof window !== "undefined") window.sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify({ idempotencyKey: storedPending.idempotencyKey, fingerprint } satisfies StoredAttemptKey));
    }
    const stableIdempotencyKey = currentIdempotencyKey(fingerprint);
    const payload: CheckoutPayload = { ...snapshot, idempotencyKey: stableIdempotencyKey };
    let intent = paymentMethod === "DEVELOPMENT_PROVIDER" && reusablePending ? pendingDemoCheckout : undefined;
    if (pendingDemoCheckout && !reusablePending) setPendingDemoCheckout(undefined);
    try {
      if (!intent) {
        setPaymentPhase("creating");
        intent = await createCheckoutIntent(payload);
      }
      if (paymentMethod === "PAY_ON_SERVICE") {
        clearStoredCheckoutAttempt();
        clearCart();
        router.replace(`/checkout/confirmation?booking=${encodeURIComponent(intent.bookingId)}`);
        return;
      }
      setPendingDemoCheckout(intent);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(PENDING_DEMO_KEY, JSON.stringify({ idempotencyKey: stableIdempotencyKey, fingerprint, instrument: developmentInstrument, intent, snapshot } satisfies StoredDemoAttempt));
      }
      setPaymentPhase("capturing");
      const receipt = await captureDevelopmentPayment(intent, stableIdempotencyKey);
      setDevelopmentReceipt(receipt);
      setError("");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "The checkout request could not be completed.";
      if (intent && paymentMethod === "DEVELOPMENT_PROVIDER") {
        setPendingDemoCheckout(intent);
        setError(`Booking ${intent.bookingReference} is saved, but demo payment was not confirmed. No payment receipt was issued. ${message} Retry uses the same idempotency key.`);
      } else if (paymentMethod === "PAY_ON_SERVICE") {
        setError(`${message} The booking was not confirmed; no payment was taken.`);
      } else {
        setError(`${message} No demo payment receipt was issued; try again.`);
      }
    } finally {
      setBusy(false);
      setPaymentPhase("idle");
    }
  };

  return (
    <div className="page-shell py-8 sm:py-12">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
      <div className="mt-7"><p className="eyebrow">Secure checkout</p><h1 className="display-title mt-2 text-4xl sm:text-5xl">Turn the cart into a scheduled visit.</h1></div>
      <nav aria-label="Checkout progress" className="hide-scrollbar mt-7 overflow-x-auto pb-2"><ol className="flex min-w-[620px] items-center">{steps.map((item, index) => <li key={item.key} className="flex flex-1 items-center"><span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold", index < activeIndex ? "border-brand bg-brand text-white" : index === activeIndex ? "border-signal bg-signal text-ink" : "border-[#CAD5E4] bg-white text-[#77849A]")}>{index < activeIndex ? <Check aria-hidden="true" className="h-4 w-4" /> : index + 1}</span><span className={cn("ml-2 text-xs font-bold", index <= activeIndex ? "text-ink" : "text-[#8490A3]")}>{item.label}</span>{index < steps.length - 1 ? <span className={cn("mx-3 h-px flex-1", index < activeIndex ? "bg-brand" : "bg-[#D6DFEB]")} /> : null}</li>)}</ol></nav>

      <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <section className="surface-card p-5 sm:p-7">
          {step === "address" ? <AddressStep address={address} setAddress={setAddress} onSubmit={continueAddress} busy={busy} /> : null}
          {step === "schedule" ? <ScheduleStep date={scheduledDate} setDate={setScheduledDate} slot={timeSlot} setSlot={setTimeSlot} onSubmit={continueSchedule} onBack={() => setStep("address")} /> : null}
          {step === "login" ? <div><button type="button" onClick={() => setStep("schedule")} className="mb-5 inline-flex items-center gap-1 rounded-full text-xs font-bold text-[#5E6B82] hover:text-brand"><ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />Back to schedule</button><OtpLogin compact onSuccess={() => setStep("payment")} /></div> : null}
          {step === "payment" ? <PaymentStep value={paymentMethod} instrument={developmentInstrument} totalPaise={totalPaise} setValue={setPaymentMethod} setInstrument={setDevelopmentInstrument} onBack={() => setStep(profile ? "schedule" : "login")} onContinue={() => { setError(""); setStep("review"); }} /> : null}
          {step === "review" ? <ReviewStep address={addressText} date={scheduledDate} slot={timeSlot} payment={paymentMethod} instrument={developmentInstrument} totalPaise={totalPaise} pendingIntent={pendingDemoCheckout} onBack={pendingDemoCheckout ? undefined : () => setStep("payment")} onSubmit={() => void placeBooking()} busy={busy} paymentPhase={paymentPhase} /> : null}
          {error ? <p role="alert" className="mt-5 rounded-2xl border border-[#F0B2AB] bg-[#FFF1EF] p-4 text-sm leading-5 text-[#8F1B13]">{error}</p> : null}
        </section>

        <aside className="surface-card p-5 lg:sticky lg:top-28"><h2 className="display-title text-xl">Booking summary</h2><ul className="mt-4 space-y-3 border-b border-[#DEE5EF] pb-4">{items.map((item) => <li key={item.id} className="flex justify-between gap-3 text-sm"><span><strong>{item.serviceName}</strong>{item.variantName ? <span className="mt-0.5 block text-xs text-[#65728A]">{item.variantName} · Qty {item.quantity}</span> : null}</span><span className="font-semibold">{formatMoney(item.unitPricePaise * item.quantity)}</span></li>)}</ul><dl className="mt-4 space-y-2 text-sm"><div className="flex justify-between text-[#5C6980]"><dt>Subtotal</dt><dd>{formatMoney(subtotalPaise)}</dd></div><div className="flex justify-between text-[#5C6980]"><dt>Estimated GST</dt><dd>{formatMoney(taxPaise)}</dd></div><div className="flex justify-between border-t border-[#DEE5EF] pt-3 font-bold"><dt>Total</dt><dd className="font-display text-lg">{formatMoney(totalPaise)}</dd></div></dl><p className="mt-4 flex gap-2 rounded-2xl bg-[#EFF8F3] p-3 text-xs leading-5 text-[#3E614C]"><ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />The live API remains authoritative for serviceability, tax, price and slot capacity.</p></aside>
      </div>
    </div>
  );
}

function AddressStep({ address, setAddress, onSubmit, busy }: { address: AddressInput; setAddress: (value: AddressInput) => void; onSubmit: (event: FormEvent) => void; busy: boolean }) {
  const field = (key: keyof AddressInput) => ({ value: address[key] ?? "", onChange: (event: React.ChangeEvent<HTMLInputElement>) => setAddress({ ...address, [key]: event.target.value }) });
  return <form onSubmit={onSubmit}><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><Home aria-hidden="true" className="h-5 w-5" /></span><h2 className="display-title mt-5 text-2xl">Where should the professional arrive?</h2><p className="mt-2 text-sm leading-6 text-[#5A667D]">This address is checked against service coverage before scheduling.</p><div className="mt-6 grid gap-4 sm:grid-cols-2"><Input label="Recipient name" placeholder="e.g. Ananya Rao" autoComplete="name" required {...field("recipientName")} /><Input label="Mobile number" type="tel" placeholder="e.g. 98765 43210" autoComplete="tel-national" required inputMode="numeric" maxLength={10} {...field("mobile")} /><Input label="House / building" placeholder="e.g. Flat 2B, Lakshmi Nilaya" autoComplete="address-line1" required {...field("house")} /><Input label="Street / locality" placeholder="e.g. 6th Main, Kuvempunagar" autoComplete="address-line2" required {...field("street")} /><Input label="Landmark" placeholder="e.g. Near Kuvempu Park" {...field("landmark")} /><Input label="Pincode" placeholder="e.g. 570023" autoComplete="postal-code" required inputMode="numeric" maxLength={6} {...field("pincode")} /></div><Button type="submit" size="lg" className="mt-6" loading={busy}>Check address <ArrowRight aria-hidden="true" className="h-4 w-4" /></Button></form>;
}

function Input({ label, required, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; required?: boolean }) { const id = `checkout-${label.toLowerCase().replace(/\W+/g, "-")}`; return <div><label htmlFor={id} className="mb-2 block text-sm font-bold">{label}{required ? <span className="text-[#B42318]"> *</span> : null}</label><input id={id} required={required} className="input-shell" {...props} /></div>; }

function ScheduleStep({ date, setDate, slot, setSlot, onSubmit, onBack }: { date: string; setDate: (value: string) => void; slot: string; setSlot: (value: string) => void; onSubmit: (event: FormEvent) => void; onBack: () => void }) {
  return <form onSubmit={onSubmit}><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><CalendarDays aria-hidden="true" className="h-5 w-5" /></span><h2 className="display-title mt-5 text-2xl">Choose a preferred visit window.</h2><p className="mt-2 text-sm leading-6 text-[#5A667D]">WhyX confirms capacity and professional availability before final booking.</p><label htmlFor="schedule-date" className="mb-2 mt-6 block text-sm font-bold">Service date</label><input id="schedule-date" type="date" min={indiaDate(1)} value={date} onChange={(event) => setDate(event.target.value)} className="input-shell max-w-sm" /><fieldset className="mt-6"><legend className="text-sm font-bold">Available time windows</legend><div className="mt-3 grid gap-2 sm:grid-cols-2">{slots.map((item) => <label key={item} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 transition", slot === item ? "border-brand bg-[#EEF5FF]" : "border-[#D4DEEB] hover:border-[#9CB6DB]")}><input type="radio" name="slot" value={item} checked={slot === item} onChange={() => setSlot(item)} className="accent-[#0153D6]" /><Clock3 aria-hidden="true" className="h-4 w-4 text-brand" /><span className="text-sm font-bold">{item}</span></label>)}</div></fieldset><div className="mt-6 flex gap-2"><Button type="button" variant="outline" onClick={onBack}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back</Button><Button type="submit">Continue <ArrowRight aria-hidden="true" className="h-4 w-4" /></Button></div></form>;
}

function ReviewStep({ address, date, slot, payment, instrument, totalPaise, pendingIntent, onBack, onSubmit, busy, paymentPhase }: { address: string; date: string; slot: string; payment: CheckoutPaymentMethod; instrument: DevelopmentPaymentInstrument; totalPaise: number; pendingIntent?: CheckoutIntent; onBack?: () => void; onSubmit: () => void; busy: boolean; paymentPhase: "idle" | "creating" | "capturing" }) {
  const paymentLabel = payment === "PAY_ON_SERVICE" ? "Pay after service" : developmentPaymentLabel(instrument);
  const actionLabel = payment === "PAY_ON_SERVICE" ? "Place booking" : pendingIntent ? "Retry demo payment" : "Place booking & complete demo payment";
  const progressLabel = paymentPhase === "creating" ? "Creating the authoritative booking…" : paymentPhase === "capturing" ? "Waiting for API capture confirmation…" : "";
  return <div><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><CheckCircle2 aria-hidden="true" className="h-5 w-5" /></span><h2 className="display-title mt-5 text-2xl">One last check.</h2><p className="mt-2 text-sm leading-6 text-[#5A667D]">WhyX will perform a final authoritative revalidation when you place the booking.</p>{pendingIntent ? <div className="mt-5 rounded-2xl border border-[#F1C27D] bg-[#FFF8EE] p-4 text-sm leading-6 text-[#70451D]"><strong>Booking {pendingIntent.bookingReference} already exists.</strong><span className="block">Its payment is still pending, so the method is locked. Retry calls only the capture endpoint with the original idempotency key.</span></div> : null}<dl className="mt-6 divide-y divide-[#DEE5EF] rounded-2xl border border-[#DEE5EF] px-4"><ReviewRow icon={MapPin} label="Address" value={address} /><ReviewRow icon={CalendarDays} label="Schedule" value={`${date} · ${slot}`} /><ReviewRow icon={WalletCards} label="Payment" value={paymentLabel} /><ReviewRow icon={CreditCard} label="Estimated total" value={formatMoney(totalPaise)} /></dl><p className="mt-5 text-xs leading-5 text-[#637088]">{payment === "DEVELOPMENT_PROVIDER" ? "Demo card and UPI inputs were discarded before this review and are never included in the API payload." : "The amount remains payable after the approved service is completed."} Cancellation terms remain visible in the booking record.</p>{progressLabel ? <p role="status" aria-live="polite" className="mt-4 text-sm font-semibold text-brand">{progressLabel}</p> : null}<div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">{onBack ? <Button variant="outline" onClick={onBack} disabled={busy}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back</Button> : null}<Button size="lg" loading={busy} onClick={onSubmit}>{actionLabel} <CheckCircle2 aria-hidden="true" className="h-4 w-4" /></Button></div></div>;
}

function ReviewRow({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) { return <div className="flex gap-3 py-4"><Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><div><dt className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#77849A]">{label}</dt><dd className="mt-1 text-sm font-semibold leading-5 text-ink">{value}</dd></div></div>; }
