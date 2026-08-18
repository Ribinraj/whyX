"use client";

import { ArrowRight, Bell, CalendarCheck2, ChevronRight, FileText, LogOut, MessageSquareText, ReceiptText, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { AddressManager } from "@/components/account/address-manager";
import { Button, buttonClassName } from "@/components/ui/button";
import { StatePanel } from "@/components/ui/state-panel";
import { getBookings, getCustomerAddresses, getQuoteRequests } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import type { Booking, CustomerAddress, QuoteRequestSummary } from "@/lib/types";

const accountLinks = [
  { href: "/bookings", icon: CalendarCheck2, title: "Bookings", copy: "Track visits and see service history" },
  { href: "/account#quotes", icon: MessageSquareText, title: "Quote requests", copy: "Review requests and quotation revisions" },
  { href: "/account#payments", icon: ReceiptText, title: "Payments & invoices", copy: "Keep commercial records in one place" },
  { href: "mailto:support@whyx.in", icon: Bell, title: "Help & notifications", copy: "Reach the Mysuru operations desk" },
];

interface AccountRecords {
  addresses: CustomerAddress[];
  bookings: Booking[];
  quotes: QuoteRequestSummary[];
}

export function AccountPage() {
  const router = useRouter();
  const { profile, hydrated, sessionStatus, revalidateSession, signOut } = useAuth();
  const [records, setRecords] = useState<AccountRecords>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const loadRun = useRef(0);

  const load = useCallback(async () => {
    if (!profile) return;
    const run = ++loadRun.current;
    setLoading(true);
    setError("");
    setRecords(undefined);
    try {
      const [addresses, bookingResult, quotes] = await Promise.all([
        getCustomerAddresses(),
        getBookings(),
        getQuoteRequests(),
      ]);
      if (run !== loadRun.current) return;
      setRecords({ addresses, bookings: bookingResult.data, quotes });
    } catch {
      if (run !== loadRun.current) return;
      setError("Your live account records could not be loaded. Check your connection and try again.");
    } finally {
      if (run === loadRun.current) setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    if (sessionStatus === "authenticated" && profile) void load();
    else {
      loadRun.current += 1;
      setRecords(undefined);
      setLoading(false);
      setError("");
    }
  }, [sessionStatus, profile, load]);

  if (!hydrated || sessionStatus === "checking") return <AccountSkeleton />;
  if (sessionStatus === "expired") {
    return <div className="page-shell py-14"><StatePanel type="error" title="Your session expired" description="Sign in again with your mobile OTP before viewing addresses, bookings, quotes, or invoices."><Link href="/login?next=/account" className={buttonClassName("primary", "lg", "mt-6")}>Sign in again <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></StatePanel></div>;
  }
  if (sessionStatus === "unavailable") {
    return <div className="page-shell py-14"><StatePanel type="error" title="Account verification is unavailable" description="WhyX could not verify your saved session. No account records are shown until verification succeeds." actionLabel="Try again" onAction={() => void revalidateSession()} /></div>;
  }
  if (sessionStatus === "anonymous" || !profile) {
    return <div className="page-shell py-14"><StatePanel type="empty" title="Your WhyX account starts with OTP" description="Sign in to manage saved addresses, bookings, quotation requests, payments and service records."><Link href="/login?next=/account" className={buttonClassName("primary", "lg", "mt-6")}>Sign in securely <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></StatePanel></div>;
  }
  if (loading || !records) {
    if (error) return <div className="page-shell py-14"><StatePanel type="error" title="Account records are unavailable" description={error} actionLabel="Try again" onAction={() => void load()}><Button type="button" variant="ghost" className="mt-3" onClick={() => { signOut(); router.replace("/"); }}>Sign out</Button></StatePanel></div>;
    return <AccountSkeleton />;
  }

  const completedBookings = records.bookings.filter((booking) => booking.status === "COMPLETED");
  const updateAddresses = (addresses: CustomerAddress[]) => setRecords((current) => current ? { ...current, addresses } : current);

  return (
    <div className="page-shell py-8 sm:py-12">
      <section className="overflow-hidden rounded-[2rem] bg-ink text-white shadow-float"><div className="locator-grid grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center"><div className="flex items-center gap-4"><span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white text-brand"><UserRound aria-hidden="true" className="h-7 w-7" /></span><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-white/55">WhyX customer</p><h1 className="mt-1 font-display text-3xl font-semibold tracking-[-0.03em]">{profile.name}</h1><p className="mt-1 text-sm text-white/65">{profile.mobile}{profile.email ? ` · ${profile.email}` : ""}</p></div></div><div className="flex flex-wrap gap-2">{profile.mobileVerified ? <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold"><ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#55D99B]" />Mobile verified</span> : null}<Button variant="ghost" size="sm" className="border border-white/15 text-white hover:bg-white/10" onClick={() => { signOut(); router.replace("/"); }}><LogOut aria-hidden="true" className="h-4 w-4" />Sign out</Button></div></div></section>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div>
          <div className="grid gap-3 sm:grid-cols-2">{accountLinks.map((item) => <Link key={item.title} href={item.href} className="group surface-card flex items-center gap-4 p-5 transition motion-reduce:transition-none motion-reduce:hover:translate-y-0 hover:-translate-y-0.5 hover:border-[#AEC2DE]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><item.icon aria-hidden="true" className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="font-display font-bold">{item.title}</span><span className="mt-1 block text-xs leading-5 text-[#65728A]">{item.copy}</span></span><ChevronRight aria-hidden="true" className="h-4 w-4 text-[#8591A4] transition motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:text-brand motion-reduce:group-hover:translate-x-0" /></Link>)}</div>

          <section id="quotes" className="surface-card mt-6 scroll-mt-28 p-5 sm:p-6"><div className="flex items-center justify-between gap-4"><div><p className="eyebrow">Quote requests</p><h2 className="display-title mt-2 text-2xl">Custom work & quotations</h2></div><span className="grid h-11 min-w-11 place-items-center rounded-full bg-[#EAF2FF] px-3 font-display font-bold text-brand">{records.quotes.length}</span></div>{records.quotes.length ? <ul className="mt-5 space-y-3">{records.quotes.map((quote) => <QuoteRecord key={quote.id} quote={quote} />)}</ul> : <div className="mt-5 flex items-start gap-3 rounded-2xl border border-dashed border-[#C7D3E3] p-4"><MessageSquareText aria-hidden="true" className="mt-0.5 h-5 w-5 text-brand" /><div><p className="text-sm font-bold">No quote requests yet</p><p className="mt-1 text-xs leading-5 text-[#65728A]">Furniture and unusual repair work begin with photos and a scoped quotation.</p><Link href="/services/furniture-repairs" className="quiet-link mt-2 inline-flex text-xs">Start a furniture request</Link></div></div>}</section>

          <section id="payments" className="surface-card mt-6 scroll-mt-28 p-5 sm:p-6"><p className="eyebrow">Payments & invoices</p><h2 className="display-title mt-2 text-2xl">Commercial records stay attached.</h2>{completedBookings.length ? <ul className="mt-5 space-y-3">{completedBookings.slice(0, 3).map((booking) => <li key={booking.id}><Link href={`/bookings/${booking.id}`} className="flex items-center gap-3 rounded-2xl border border-[#DCE4EF] p-4 transition motion-reduce:transition-none hover:border-brand"><FileText aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{booking.serviceName}</span><span className="mt-1 block text-xs text-[#65728A]">{booking.reference} · Completed</span></span><ChevronRight aria-hidden="true" className="h-4 w-4 text-[#8591A4]" /></Link></li>)}</ul> : <div className="mt-5 flex items-start gap-3 rounded-2xl bg-canvas p-4"><FileText aria-hidden="true" className="mt-0.5 h-5 w-5 text-brand" /><p className="text-sm leading-6 text-[#56637B]">Invoices appear here after a live booking is completed. Catalogue price changes never alter its recorded total.</p></div>}</section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28">
          <AddressManager addresses={records.addresses} profile={profile} onAddressesChange={updateAddresses} />
          <section className="surface-card p-5"><p className="eyebrow">Recent activity</p><h2 className="display-title mt-2 text-xl">Bookings</h2>{records.bookings.length ? <ul className="mt-4 space-y-3">{records.bookings.slice(0, 3).map((booking) => <li key={booking.id}><Link href={`/bookings/${booking.id}`} className="block rounded-2xl border border-[#DCE4EF] p-3 transition motion-reduce:transition-none hover:border-brand"><p className="truncate text-sm font-bold">{booking.serviceName}</p><p className="mt-1 text-xs text-[#65728A]">{booking.scheduledDate} · {booking.status.replaceAll("_", " ")}</p></Link></li>)}</ul> : <p className="mt-4 text-sm leading-6 text-[#5E6B82]">No bookings are attached to this account yet.</p>}<Link href="/bookings" className={buttonClassName("outline", "sm", "mt-4 w-full")}>All bookings <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></section>
        </aside>
      </div>
    </div>
  );
}

function AccountSkeleton() {
  return <div className="page-shell py-12" aria-label="Loading account" aria-busy="true"><div className="skeleton h-44 rounded-[2rem]" /><div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"><div className="space-y-5"><div className="skeleton h-40 rounded-3xl" /><div className="skeleton h-64 rounded-3xl" /></div><div className="skeleton h-96 rounded-3xl" /></div></div>;
}

function QuoteRecord({ quote }: { quote: QuoteRequestSummary }) {
  const linkedBooking = quote.serviceRequests[0];
  const currentRevision = quote.quotations.find((quotation) => quotation.currentRevision)?.currentRevision;
  const latestStatus = quote.statusHistory?.[0];
  const customerRequestedRevision = quote.status === "MORE_INFO_REQUIRED"
    && latestStatus?.fromStatus === "QUOTED"
    && latestStatus.toStatus === "MORE_INFO_REQUIRED"
    && latestStatus.actorType === "CUSTOMER";
  const hint = quote.status === "QUOTED"
    ? "Your latest quotation is ready for a decision."
    : quote.status === "MORE_INFO_REQUIRED"
      ? customerRequestedRevision
        ? "Your requested changes are with the quotation team."
        : "The quotation team needs your reply."
      : quote.status === "ACCEPTED"
        ? "Accepted — continue with the linked booking."
        : quote.status === "REJECTED"
          ? "Declined — the recorded request remains available."
          : "WhyX is reviewing the scope and evidence.";
  return <li className="rounded-2xl border border-[#DCE4EF] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-bold">{quote.service.name}</p><p className="mt-1 text-xs text-[#65728A]">{quote.reference} · {formatDate(quote.createdAt)}</p></div><div className="text-right"><span className="rounded-full bg-[#EAF2FF] px-3 py-1 text-[0.62rem] font-extrabold uppercase tracking-[0.08em] text-brand">{quote.status.replaceAll("_", " ")}</span>{currentRevision ? <p className="mt-2 font-display text-lg font-bold text-ink">{formatMoney(currentRevision.totalPaise)}</p> : null}</div></div><p className="mt-3 text-xs leading-5 text-[#65728A]">{hint}</p><div className="mt-4 flex flex-wrap gap-2"><Link href={`/quotes/${quote.id}`} className={buttonClassName(quote.status === "QUOTED" || quote.status === "MORE_INFO_REQUIRED" ? "secondary" : "outline", "sm")}>View quotation <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" /></Link>{linkedBooking ? <Link href={`/bookings/${linkedBooking.id}`} className={buttonClassName("outline", "sm")}>View linked booking <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" /></Link> : null}</div></li>;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
