"use client";

import { ArrowRight, CalendarDays, MapPin, Plus, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ServiceImage } from "@/components/ui/service-image";
import { StatePanel } from "@/components/ui/state-panel";
import { buttonClassName } from "@/components/ui/button";
import { getBookings } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { Booking } from "@/lib/types";

export function BookingsPage() {
  const { profile, hydrated } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true); setError("");
    try {
      const result = await getBookings();
      setBookings(result.data);
      setNotice(result.notice ?? "");
    } catch {
      setError("Bookings could not be loaded. Check your connection and try again.");
    } finally { setLoading(false); }
  };

  useEffect(() => { if (profile) void load(); else setLoading(false); }, [profile]);

  if (!hydrated || loading) return <div className="page-shell py-12"><div className="skeleton h-10 w-52 rounded-lg" /><div className="mt-8 grid gap-4"><div className="skeleton h-48 rounded-3xl" /><div className="skeleton h-48 rounded-3xl" /></div></div>;
  if (!profile) return <div className="page-shell py-14"><StatePanel type="empty" title="Sign in to see your service history" description="WhyX protects booking addresses, visit details and invoices behind mobile OTP sign-in."><Link href="/login?next=/bookings" className={buttonClassName("primary", "lg", "mt-6")}>Sign in with OTP <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></StatePanel></div>;

  return (
    <div className="page-shell py-8 sm:py-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="eyebrow">Your bookings</p><h1 className="display-title mt-2 text-4xl sm:text-5xl">Every visit, one clear record.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#58657C]">Track active work, review completed visits and keep commercial details tied to the original booking.</p></div><Link href="/services" className={buttonClassName("primary", "md")}><Plus aria-hidden="true" className="h-4 w-4" />Book a service</Link></div>
      {notice ? <p className="mt-6 rounded-2xl border border-[#BED0EC] bg-[#EAF2FF] p-4 text-xs leading-5 text-[#234777]">{notice}</p> : null}
      <div className="mt-7">
        {error ? <StatePanel type="error" title="Bookings are unavailable" description={error} actionLabel="Try again" onAction={() => void load()} /> : bookings.length ? <div className="space-y-4">{bookings.map((booking) => <BookingCard key={booking.id} booking={booking} />)}</div> : <StatePanel type="empty" title="No bookings yet" description="Your confirmed WhyX services will appear here with schedule and tracking details."><Link href="/services" className={buttonClassName("primary", "lg", "mt-6")}>Find a service <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></StatePanel>}
      </div>
    </div>
  );
}

function BookingCard({ booking }: { booking: Booking }) {
  return <article className="surface-card overflow-hidden p-4 sm:p-5"><div className="grid gap-5 sm:grid-cols-[150px_1fr_auto] sm:items-center"><ServiceImage src={booking.serviceImage} alt={booking.serviceName} className="h-32 rounded-2xl sm:h-28" /><div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-[0.62rem] font-extrabold uppercase tracking-[0.1em] ${booking.status === "COMPLETED" ? "bg-[#E8F7EF] text-success" : "bg-[#EAF2FF] text-brand"}`}>{booking.status.replaceAll("_", " ")}</span>{booking.source === "seed" ? <span className="rounded-full border border-[#D0D9E6] px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-[#6A778D]">Review record</span> : null}</div><h2 className="mt-3 font-display text-xl font-bold">{booking.serviceName}</h2><p className="mt-1 text-xs font-semibold text-[#65728A]">{booking.reference}</p><div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#5A677E]"><span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" className="h-3.5 w-3.5 text-brand" />{booking.scheduledDate} · {booking.timeSlot}</span><span className="inline-flex items-center gap-1.5"><ReceiptText aria-hidden="true" className="h-3.5 w-3.5 text-brand" />{formatMoney(booking.totalPaise)}</span><span className="inline-flex items-center gap-1.5"><MapPin aria-hidden="true" className="h-3.5 w-3.5 text-brand" />{booking.address.split(",").slice(-3).join(",")}</span></div></div><Link href={`/bookings/${booking.id}`} className={buttonClassName("outline", "md", "w-full sm:w-auto")}>{booking.status === "COMPLETED" ? "View record" : "Track visit"}<ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div></article>;
}
