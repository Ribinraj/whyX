"use client";

import { ArrowLeft, CalendarDays, Check, CircleAlert, Clock3, MapPin, MessageCircle, Phone, ReceiptText, ShieldCheck, Star, UserRound, Wrench } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, buttonClassName } from "@/components/ui/button";
import { BookingReviewCard } from "@/components/booking/booking-review";
import { ServiceImage } from "@/components/ui/service-image";
import { StatePanel } from "@/components/ui/state-panel";
import { confirmBookingCompletion, getBooking } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { Booking } from "@/lib/types";

export function BookingTracker({ id }: { id: string }) {
  const [booking, setBooking] = useState<Booking>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completing, setCompleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      setBooking(await getBooking(id));
    } catch { setError("This booking could not be loaded. Check your connection and try again."); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function confirmCompletion() {
    if (!booking) return;
    setCompleting(true);
    setActionError("");
    setActionSuccess("");
    try {
      setBooking(await confirmBookingCompletion(booking.id));
      setActionSuccess("Completion confirmed. Your invoice and final service record are now available.");
    } catch {
      setActionError("Completion could not be confirmed. Refresh the booking before trying again.");
    } finally {
      setCompleting(false);
    }
  }
  if (loading) return <div className="page-shell py-12"><div className="skeleton h-8 w-44 rounded-lg" /><div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="skeleton h-[560px] rounded-3xl" /><div className="skeleton h-80 rounded-3xl" /></div></div>;
  if (error) return <div className="page-shell py-14"><StatePanel type="error" title="Booking is unavailable" description={error} actionLabel="Try again" onAction={() => void load()} /></div>;
  if (!booking) return <div className="page-shell py-14"><StatePanel type="empty" title="Booking not found" description="This reference is not in your current WhyX account."><Link href="/bookings" className={buttonClassName("outline", "lg", "mt-6")}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to bookings</Link></StatePanel></div>;

  return (
    <div className="page-shell py-8 sm:py-12">
      <Link href="/bookings" className="inline-flex items-center gap-1 rounded-full text-xs font-bold text-[#5D6A81] hover:text-brand"><ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />All bookings</Link>
      <div className="mt-6 grid gap-7 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div>
          <section className="surface-card overflow-hidden"><div className="grid sm:grid-cols-[220px_1fr]"><ServiceImage src={booking.serviceImage} alt={booking.serviceName} className="h-52 sm:h-full" /><div className="p-6"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-[#EAF2FF] px-3 py-1 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-brand">{booking.status.replaceAll("_", " ")}</span></div><h1 className="display-title mt-4 text-3xl">{booking.serviceName}</h1><p className="mt-2 text-sm font-semibold text-[#65728A]">{booking.reference}</p><div className="mt-5 grid gap-3 text-sm text-[#526078] sm:grid-cols-2"><span className="flex gap-2"><CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 text-brand" />{booking.scheduledDate}</span><span className="flex gap-2"><Clock3 aria-hidden="true" className="mt-0.5 h-4 w-4 text-brand" />{booking.timeSlot}</span><span className="flex gap-2 sm:col-span-2"><MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{booking.address}</span></div></div></div></section>

          <section className="surface-card mt-5 p-5 sm:p-7"><p className="eyebrow">Live service timeline</p><h2 className="display-title mt-2 text-2xl">From confirmation to closure</h2><ol className="mt-7">{booking.timeline.map((item, index) => <li key={item.stage} className="relative grid grid-cols-[38px_1fr] gap-3 pb-7 last:pb-0">{index < booking.timeline.length - 1 ? <span className={`absolute left-[18px] top-8 h-[calc(100%-1rem)] w-px ${item.complete ? "bg-brand" : "bg-[#D6DFEA]"}`} /> : null}<span className={`relative z-10 grid h-9 w-9 place-items-center rounded-full border-2 ${item.complete ? "border-brand bg-brand text-white" : "border-[#C9D4E3] bg-white text-[#8995A8]"}`}>{item.complete ? <Check aria-hidden="true" className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-current" />}</span><div className={item.complete ? "" : "opacity-65"}><div className="flex flex-wrap items-center gap-2"><h3 className="font-display font-bold">{item.label}</h3>{item.current ? <span className="rounded-full bg-signal px-2 py-1 text-[0.58rem] font-extrabold uppercase tracking-[0.1em] text-ink">Current</span> : null}</div><p className="mt-1 text-sm leading-5 text-[#5C6980]">{item.description}</p>{item.at ? <p className="mt-1 text-xs font-semibold text-[#7A869A]">{item.at}</p> : null}</div></li>)}</ol></section>
          {booking.status === "CUSTOMER_CONFIRMATION_PENDING" ? <section className="mt-5 rounded-3xl border border-[#B9DDC9] bg-[#EFFAF4] p-5 sm:p-6"><p className="eyebrow text-success">Your decision</p><h2 className="display-title mt-2 text-2xl">Confirm the completed work</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#526A5D]">The professional has submitted after-work evidence. Confirm only after you have reviewed the result; this closes the booking and creates its final invoice.</p>{actionError ? <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl border border-[#EFC5C0] bg-white p-3 text-sm text-[#9B241B]"><CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />{actionError}</p> : null}<Button type="button" variant="secondary" className="mt-5" loading={completing} onClick={() => void confirmCompletion()}>Confirm service completion</Button></section> : null}
          {actionSuccess ? <p role="status" className="mt-5 rounded-2xl border border-[#B9DDC9] bg-[#EFFAF4] p-4 text-sm font-semibold text-success">{actionSuccess}</p> : null}
          {booking.status === "COMPLETED" && booking.source === "api" ? <BookingReviewCard bookingId={booking.id} /> : null}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28">
          {booking.professional ? <section className="surface-card p-5"><p className="eyebrow">Assigned professional</p><div className="mt-4 flex items-center gap-3"><span className="grid h-14 w-14 place-items-center rounded-full bg-[#EAF2FF] text-brand"><UserRound aria-hidden="true" className="h-6 w-6" /></span><div><h2 className="font-display text-lg font-bold">{booking.professional.name}</h2><p className="text-xs text-[#65728A]">{booking.professional.role}</p>{booking.professional.rating !== undefined ? <p className="mt-1 flex items-center gap-1 text-xs font-bold"><Star aria-hidden="true" className="h-3.5 w-3.5 fill-signal text-signal" />{booking.professional.rating}</p> : null}</div></div><div className="mt-5 grid grid-cols-2 gap-2"><a href={`tel:${booking.professional.maskedMobile.replace(/[^\d+]/g, "")}`} className={buttonClassName("outline", "sm")}><Phone aria-hidden="true" className="h-4 w-4" />Call</a><a href="mailto:support@whyx.in" className={buttonClassName("outline", "sm")}><MessageCircle aria-hidden="true" className="h-4 w-4" />Support</a></div><p className="mt-3 flex gap-2 text-xs leading-5 text-[#65728A]"><ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" />Contact details are shown only for the active service assignment.</p></section> : <section className="surface-card p-5"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><Wrench aria-hidden="true" className="h-5 w-5" /></span><h2 className="mt-4 font-display text-lg font-bold">Matching a professional</h2><p className="mt-2 text-sm leading-6 text-[#5A677E]">WhyX will display verified professional details here after assignment.</p></section>}
          <section className="surface-card p-5"><h2 className="display-title text-xl">Commercial record</h2><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-[#5E6B82]">Original total</dt><dd className="font-bold">{formatMoney(booking.totalPaise)}</dd></div><div className="flex justify-between gap-3"><dt className="text-[#5E6B82]">Payment</dt><dd className="font-bold">{booking.paymentStatus.replaceAll("_", " ")}</dd></div></dl><p className="mt-4 flex gap-2 border-t border-[#DEE5EF] pt-4 text-xs leading-5 text-[#65728A]"><ReceiptText aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />Catalogue price changes never alter this booking’s recorded total.</p></section>
        </aside>
      </div>
    </div>
  );
}
