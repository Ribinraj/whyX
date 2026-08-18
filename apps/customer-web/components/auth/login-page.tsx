"use client";

import { ArrowRight, CalendarCheck2, ClipboardList, MapPin } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { OtpLogin } from "@/components/auth/otp-login";
import { useAuth } from "@/components/auth/auth-provider";
import { buttonClassName } from "@/components/ui/button";

export function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();
  const rawNext = searchParams.get("next");
  const next = rawNext?.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";

  if (profile) return <div className="page-shell py-16"><div className="surface-card mx-auto max-w-xl p-8 text-center"><h1 className="display-title text-3xl">You’re signed in, {profile.name.split(" ")[0]}.</h1><p className="mt-3 text-sm text-[#58657D]">Your bookings and saved details are ready.</p><Link href={next} className={buttonClassName("primary", "lg", "mt-6")}>Continue <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div></div>;

  return (
    <div className="page-shell grid gap-8 py-10 lg:grid-cols-[1fr_440px] lg:items-center lg:py-16">
      <div className="rounded-[2rem] bg-ink p-7 text-white sm:p-10 lg:min-h-[550px] lg:p-12"><p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-signal">Your WhyX account</p><h1 className="mt-4 max-w-xl font-display text-4xl font-semibold leading-[1.02] tracking-[-0.05em] sm:text-6xl">One mobile number. Every home-service record.</h1><p className="mt-5 max-w-lg text-sm leading-7 text-white/65">Sign in only when you need to book, track, approve or review. Browsing stays open to everyone.</p><div className="mt-10 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">{[[MapPin, "Saved addresses"], [CalendarCheck2, "Live visit status"], [ClipboardList, "Quotes & invoices"]].map(([Icon, label]) => { const ItemIcon = Icon as typeof MapPin; return <div key={label as string} className="rounded-2xl border border-white/15 bg-white/10 p-4"><ItemIcon aria-hidden="true" className="h-5 w-5 text-signal" /><p className="mt-4 text-sm font-bold">{label as string}</p></div>; })}</div></div>
      <OtpLogin onSuccess={() => router.replace(next)} />
    </div>
  );
}
