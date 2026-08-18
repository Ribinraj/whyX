"use client";

import { ArrowRight, CalendarCheck2, Check, ClipboardCheck, Headphones, MapPinned, MessageCircleQuestion, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";
import { useCatalogue } from "@/components/services/catalogue-provider";
import { useLocation } from "@/components/location/location-provider";
import { HomeHero } from "@/components/home/home-hero";
import { ServiceCard } from "@/components/services/service-card";
import { ServiceImage } from "@/components/ui/service-image";
import { ServiceGridSkeleton } from "@/components/ui/skeletons";
import { StatePanel } from "@/components/ui/state-panel";
import { buttonClassName } from "@/components/ui/button";

const steps = [
  { icon: MapPinned, title: "Set your area", copy: "WhyX checks availability for your pincode before you choose." },
  { icon: ClipboardCheck, title: "Choose clear scope", copy: "Compare inclusions, duration, variants and prices before booking." },
  { icon: CalendarCheck2, title: "Follow the visit", copy: "Pick a slot and track progress through a visible service timeline." }
];

const faqs = [
  ["How does WhyX verify professionals?", "Identity, skills and assigned service categories are reviewed before a professional can receive WhyX work. Every assignment and status update remains linked to the booking."],
  ["What happens if replacement parts are needed?", "Parts are not added silently. The professional or operations team explains the requirement and price, and additional chargeable work needs approval."],
  ["Can I book if location access is denied?", "Yes. Enter a Mysuru pincode or search an address. Browser location is only a convenient way to find your service area."],
  ["Which payments are supported?", "Pay-on-service is supported. Online payment is offered only when a configured payment provider is available; development capture is clearly labelled in development." ]
];

export function HomePage() {
  const { services, loading, error, refetch } = useCatalogue();
  const { location, openDialog } = useLocation();

  return (
    <>
      <HomeHero />

      <section id="services" className="page-shell scroll-mt-32 py-16 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="eyebrow">Choose by need</p><h2 className="display-title mt-2 max-w-2xl text-3xl sm:text-4xl">The five services Mysuru homes reach for most.</h2></div>
          <Link href="/services" className={buttonClassName("outline", "sm")}>See all services <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
        </div>

        {!location.serviceable ? (
          <div className="mt-9"><StatePanel type="unavailable" title="Service currently unavailable in your area" description={`WhyX does not yet have confirmed service coverage for ${location.label}. Browse the catalogue or choose a Mysuru pincode to see bookable services.`} actionLabel="Choose another area" onAction={openDialog}><Link href="/services" className="quiet-link mt-4 text-sm">Browse the catalogue anyway</Link></StatePanel></div>
        ) : error ? (
          <div className="mt-9"><StatePanel type="error" title="Services did not load" description={error} actionLabel="Try again" onAction={() => void refetch()} /></div>
        ) : loading ? (
          <div className="mt-9"><ServiceGridSkeleton /></div>
        ) : services.length === 0 ? (
          <div className="mt-9"><StatePanel type="empty" title="No services match this area yet" description="Try a nearby Mysuru pincode or check back as WhyX expands local coverage." actionLabel="Change service area" onAction={openDialog} /></div>
        ) : (
          <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => <ServiceCard key={service.id} service={service} />)}
          </div>
        )}
      </section>

      <section className="border-y border-[#DEE6F1] bg-white py-16 sm:py-20">
        <div className="page-shell">
          <div className="grid items-end gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div><p className="eyebrow">The service docket</p><h2 className="display-title mt-2 text-3xl sm:text-4xl">No mystery between “booked” and “done.”</h2><p className="mt-4 max-w-lg text-sm leading-6 text-[#56637A]">Each visit begins with a defined scope and becomes a single record: schedule, professional, approvals, payment and completion.</p></div>
            <div className="grid gap-3 sm:grid-cols-3">
              {steps.map((step, index) => <article key={step.title} className="rounded-3xl border border-[#DEE6F1] bg-canvas p-5"><div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand text-white"><step.icon aria-hidden="true" className="h-5 w-5" /></span><span className="font-display text-xs font-bold text-[#8994A7]">0{index + 1}</span></div><h3 className="mt-6 font-display text-lg font-bold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-[#5C6880]">{step.copy}</p></article>)}
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell py-16 sm:py-24">
        <div className="grid overflow-hidden rounded-[2rem] bg-brand text-white lg:grid-cols-[1.05fr_0.95fr]">
          <div className="p-7 sm:p-10 lg:p-14"><p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-white/60">Built for trust at home</p><h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">Clear work. Accountable people. One local desk.</h2><div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[ [ShieldCheck, "Verified for assigned work", "Professionals receive jobs that match their approved skills."], [Wrench, "Scope before tools", "Inclusions and exclusions are visible before a fixed-price booking."], [MessageCircleQuestion, "Approval for extra work", "Additional chargeable work is proposed, never quietly added."], [Headphones, "Mysuru operations support", "A local team can follow the same booking trail you see."] ].map(([Icon, title, copy]) => { const FeatureIcon = Icon as typeof ShieldCheck; return <div key={title as string} className="rounded-2xl border border-white/15 bg-white/10 p-4"><FeatureIcon aria-hidden="true" className="h-5 w-5 text-signal" /><h3 className="mt-3 font-display font-bold">{title as string}</h3><p className="mt-1 text-xs leading-5 text-white/65">{copy as string}</p></div>; })}
          </div></div>
          <div className="relative min-h-[360px]"><ServiceImage src="/images/services/home-appliance-repairs.webp" alt="WhyX professional carefully inspecting a home appliance" className="absolute inset-0 h-full" /><div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" /><div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-white/25 bg-white/90 p-4 text-ink shadow-float backdrop-blur sm:left-8 sm:right-auto sm:max-w-xs"><div className="text-sm font-bold">Transparent service record</div><p className="mt-1 text-xs leading-5 text-[#5E6A80]">Scope, approvals, payment and completion stay attached to one booking.</p></div></div>
        </div>
      </section>

      <section className="page-shell pb-16 sm:pb-24">
        <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
          <div><p className="eyebrow">Service footprint</p><h2 className="display-title mt-2 text-3xl sm:text-4xl">Made for Mysuru, area by area.</h2><p className="mt-4 text-sm leading-6 text-[#56637A]">Availability is checked at pincode level so a service shown as bookable is connected to real local coverage.</p><button type="button" onClick={openDialog} className={buttonClassName("secondary", "md", "mt-6")}>Check your pincode <MapPinned aria-hidden="true" className="h-4 w-4" /></button></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {["Gokulam", "Kuvempunagar", "Vijayanagar", "Saraswathipuram", "Hebbal", "Bogadi"].map((area) => <div key={area} className="flex items-center gap-2 rounded-2xl border border-[#DDE5F0] bg-white px-4 py-4 text-sm font-bold shadow-sm"><Check aria-hidden="true" className="h-4 w-4 text-success" />{area}</div>)}
          </div>
        </div>
      </section>

      <section className="border-t border-[#DEE6F1] bg-white py-16 sm:py-20">
        <div className="page-shell grid gap-10 lg:grid-cols-[0.65fr_1.35fr]"><div><p className="eyebrow">Useful answers</p><h2 className="display-title mt-2 text-3xl sm:text-4xl">Before your first visit.</h2></div><div className="divide-y divide-[#DDE5F0] border-y border-[#DDE5F0]">{faqs.map(([question, answer]) => <details key={question} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold"><span>{question}</span><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#EDF2FA] text-brand transition group-open:rotate-45">+</span></summary><p className="max-w-2xl pb-1 pt-3 text-sm leading-6 text-[#56637A]">{answer}</p></details>)}</div></div>
      </section>
    </>
  );
}
