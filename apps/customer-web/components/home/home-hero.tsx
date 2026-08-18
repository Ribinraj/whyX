"use client";

import { ArrowRight, CheckCircle2, ChevronDown, MapPin, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocation } from "@/components/location/location-provider";
import { Button, buttonClassName } from "@/components/ui/button";

export function HomeHero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { location, openDialog } = useLocation();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    router.push(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/services");
  };

  return (
    <section className="page-shell pt-5 sm:pt-8">
      <div className="relative overflow-hidden rounded-[2rem] bg-ink text-white shadow-float lg:min-h-[570px]">
        <div className="locator-grid absolute inset-y-0 right-0 hidden w-[45%] overflow-hidden border-l border-white/10 lg:block">
          <div className="locator-orbit left-[22%] top-[17%] h-[360px] w-[360px] animate-breathe" />
          <div className="locator-orbit left-[34%] top-[29%] h-[220px] w-[220px]" />
          <div className="absolute left-[31%] top-[42%] rounded-2xl border border-white/15 bg-white/10 px-4 py-3 shadow-xl backdrop-blur-md">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/55">WhyX desk</p>
            <p className="mt-1 font-display text-lg font-semibold">Mysuru</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-white/65"><span className="h-2 w-2 rounded-full bg-[#43D18B]" />Service network online</p>
          </div>
          <div className="absolute bottom-[16%] right-[12%] w-44 rounded-2xl bg-white p-4 text-ink shadow-float">
            <div className="flex items-center gap-2 text-xs font-bold"><ShieldCheck aria-hidden="true" className="h-4 w-4 text-brand" />Professional verified</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E6ECF5]"><div className="h-full w-[88%] rounded-full bg-signal" /></div>
            <p className="mt-2 text-[0.65rem] text-[#65718A]">Skills · identity · service history</p>
          </div>
        </div>

        <div className="relative z-10 max-w-[720px] px-5 py-9 sm:px-9 sm:py-12 lg:px-14 lg:py-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white/80 backdrop-blur"><Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-signal" />Now serving Mysuru homes</div>
          <h1 className="mt-7 max-w-2xl font-display text-[clamp(2.8rem,7vw,5.65rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
            Home help,<br /><span className="text-signal">without the guesswork.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-white/68 sm:text-lg">Choose a clear service, see what is included and follow every visit from confirmation to completion.</p>

          <form onSubmit={submit} role="search" className="mt-8 max-w-2xl rounded-[1.4rem] border border-transparent bg-white p-2 shadow-2xl ring-0 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/25 sm:flex sm:items-center">
            <button type="button" onClick={openDialog} className="flex min-h-12 w-full items-center gap-2 rounded-xl px-3 text-left text-ink transition hover:bg-[#F0F4FA] sm:w-[190px]">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-brand" />
              <span className="min-w-0 flex-1"><span className="block text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#74819A]">Your area</span><span className="block truncate text-xs font-bold">{location.city || location.label} {location.pincode}</span></span>
              <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-[#6E7B91]" />
            </button>
            <div className="my-1 h-px bg-[#DCE4EF] sm:mx-1 sm:h-8 sm:w-px" />
            <label htmlFor="hero-search" className="sr-only">Search home services</label>
            <div className="flex min-h-12 flex-1 items-center gap-2 px-3 text-ink">
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[#68758C]" />
              <input id="hero-search" type="search" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#74819A] focus-visible:outline-none" placeholder="Try “leaking tap” or “deep clean”" value={query} onChange={(event) => setQuery(event.target.value)} />
              <Button size="icon" aria-label="Search services" className="h-10 w-10 min-h-10"><ArrowRight aria-hidden="true" className="h-4 w-4" /></Button>
            </div>
          </form>

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-white/65">
            {["Scope before booking", "Verified professionals", "Tracked service"].map((item) => <span key={item} className="inline-flex items-center gap-1.5"><CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[#55D99B]" />{item}</span>)}
          </div>
          <a href="#services" className={buttonClassName("ghost", "sm", "mt-8 border border-white/15 text-white hover:bg-white/10 lg:hidden")}>Browse services <ArrowRight aria-hidden="true" className="h-4 w-4" /></a>
        </div>
      </div>
    </section>
  );
}
