"use client";

import { ArrowRight, CalendarDays, CheckCircle2, Clock3, MapPin, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getBooking } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { Booking } from "@/lib/types";
import { buttonClassName } from "@/components/ui/button";
import { StatePanel } from "@/components/ui/state-panel";

export function ConfirmationPage() {
  const searchParams = useSearchParams();
  const id = searchParams.get("booking") ?? "";
  const [booking, setBooking] = useState<Booking>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) {
      setError("This confirmation link does not include a booking reference.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setBooking(await getBooking(id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The booking confirmation could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <div className="page-shell py-16"><div className="skeleton mx-auto h-[520px] max-w-3xl rounded-[2rem]" /></div>;
  if (error || !booking) return <div className="page-shell py-16"><StatePanel type="error" title="Booking confirmation is unavailable" description={error || "This booking is not in your WhyX account."} actionLabel="Try again" onAction={() => void load()}><Link href="/bookings" className={buttonClassName("outline", "lg", "mt-3")}>View bookings <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></StatePanel></div>;

  return (
    <div className="page-shell py-10 sm:py-16">
      <section className="mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-[#C8E5D5] bg-white shadow-float">
        <div className="bg-[#EFFAF4] p-6 text-center sm:p-10"><span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-success text-white shadow-[0_14px_35px_rgba(22,121,74,0.25)]"><CheckCircle2 aria-hidden="true" className="h-9 w-9" /></span><p className="eyebrow mt-6 text-success">Booking confirmed</p><h1 className="display-title mt-2 text-4xl sm:text-5xl">Your visit is on the docket.</h1><p className="mt-3 text-sm leading-6 text-[#516858]">Reference <strong>{booking.reference}</strong>. WhyX will show the assigned professional and travel updates in the booking timeline.</p></div>
        <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <Info icon={CalendarDays} label="Service" value={booking.serviceName} />
          <Info icon={Clock3} label="Visit window" value={`${booking.scheduledDate} · ${booking.timeSlot}`} />
          <Info icon={MapPin} label="Address" value={booking.address} />
          <Info icon={ReceiptText} label="Total" value={`${formatMoney(booking.totalPaise)} · ${booking.paymentStatus === "PAY_ON_SERVICE" ? "Pay after service" : booking.paymentStatus === "CAPTURED" && booking.paymentProvider === "development" ? "Demo payment received — no money moved" : booking.paymentStatus === "CAPTURED" ? "Payment received" : "Payment pending"}`} />
        </div>
        <div className="flex flex-col gap-2 border-t border-[#DEE6F0] p-5 sm:flex-row sm:justify-end sm:p-6"><Link href="/services" className={buttonClassName("outline", "lg")}>Back to services</Link><Link href={`/bookings/${booking.id}`} className={buttonClassName("primary", "lg")}>Track this booking <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div>
      </section>
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) { return <div className="flex gap-3 rounded-2xl bg-canvas p-4"><Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><div><p className="text-[0.65rem] font-bold uppercase tracking-[0.13em] text-[#718098]">{label}</p><p className="mt-1 text-sm font-semibold leading-5 text-ink">{value}</p></div></div>; }
