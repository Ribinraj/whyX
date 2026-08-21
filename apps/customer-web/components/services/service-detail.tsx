"use client";

import { ArrowRight, Check, ChevronRight, Info, MapPin, MessageSquareText, Minus, Plus, ShieldCheck, ShoppingBag, Star, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { QuoteRequestForm } from "@/components/services/quote-request-form";
import { ServiceCard } from "@/components/services/service-card";
import { Button, buttonClassName } from "@/components/ui/button";
import { ServiceImage } from "@/components/ui/service-image";
import { useCart } from "@/components/cart/cart-provider";
import { useToast } from "@/components/ui/toast-provider";
import { useLocation } from "@/components/location/location-provider";
import { formatMoney } from "@/lib/money";
import { services as allServices } from "@/lib/seed-data";
import type { Service } from "@/lib/types";
import { cn } from "@/lib/cn";
import { useCatalogue } from "@/components/services/catalogue-provider";

function lowestPricedVariant(service: Service) {
  return service.variants.reduce<Service["variants"][number] | undefined>(
    (lowest, variant) => !lowest || variant.pricePaise < lowest.pricePaise ? variant : lowest,
    undefined,
  );
}

export function ServiceDetail({ service, cityIntro = false }: { service: Service; cityIntro?: boolean }) {
  const router = useRouter();
  const { addItem } = useCart();
  const { notify } = useToast();
  const { location, openDialog } = useLocation();
  const { services: catalogueServices, source: catalogueSource, loading: catalogueLoading } = useCatalogue();
  const effectiveService = catalogueServices.find((item) => item.slug === service.slug) ?? service;
  const liveService = !catalogueLoading && catalogueSource === "api" ? effectiveService : service;
  const [variantId, setVariantId] = useState(() => lowestPricedVariant(service)?.id ?? "");
  const [addonQuantities, setAddonQuantities] = useState<Record<string, number>>({});
  const defaultVariant = useMemo(() => lowestPricedVariant(liveService), [liveService]);
  const selectedVariant = liveService.variants.find((variant) => variant.id === variantId) ?? defaultVariant;
  const selectedVariantId = selectedVariant?.id ?? "";
  const available = location.serviceable && (!location.pincode || liveService.serviceablePincodes.includes(location.pincode));
  const related = allServices.filter((item) => item.slug !== liveService.slug).slice(0, 3);
  const totalPaise = useMemo(() => {
    const base = selectedVariant?.pricePaise ?? liveService.pricePaise ?? 0;
    return base + liveService.addons.reduce((sum, addon) => sum + addon.pricePaise * (addonQuantities[addon.id] ?? 0), 0);
  }, [addonQuantities, selectedVariant, liveService.addons, liveService.pricePaise]);

  const addToCart = (checkout = false) => {
    if (!available || liveService.pricingType !== "FIXED") return;
    addItem({
      serviceId: liveService.id,
      serviceSlug: liveService.slug,
      serviceName: liveService.name,
      image: liveService.image,
      variantId: selectedVariant?.id,
      variantName: selectedVariant?.name,
      quantity: 1,
      unitPricePaise: selectedVariant?.pricePaise ?? liveService.pricePaise ?? 0,
      addons: liveService.addons.filter((addon) => (addonQuantities[addon.id] ?? 0) > 0).map((addon) => ({ addonId: addon.id, name: addon.name, quantity: addonQuantities[addon.id], unitPricePaise: addon.pricePaise }))
    });
    notify({ tone: "success", title: "Added to cart", description: `${liveService.name}${selectedVariant ? ` · ${selectedVariant.name}` : ""}` });
    if (checkout) router.push("/cart");
  };

  return (
    <>
      <div className="page-shell py-6 sm:py-9">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Services", href: "/services" }, { label: service.categoryName }]} />
        {cityIntro ? <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#BFD2EF] bg-[#EAF2FF] px-4 py-3 text-sm text-[#244A7D]"><MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /><p>This Mysuru service page reflects genuine WhyX coverage across supported local pincodes. Your exact area is rechecked before checkout.</p></div> : null}
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)] lg:items-start">
          <div>
            <ServiceImage src={service.image} alt={`${service.name} service in Mysuru`} priority className="h-[300px] rounded-[2rem] sm:h-[470px]" />
            <div className="mt-7 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#5D6A81]">
              <span className="rounded-full bg-[#E7F0FF] px-3 py-1.5 font-bold text-brand">{service.categoryName}</span>
              {liveService.reviewCount > 0 ? <span className="inline-flex items-center gap-1"><Star aria-hidden="true" className="h-4 w-4 fill-signal text-signal" /><strong className="text-ink">{liveService.rating}</strong> ({liveService.reviewCount})</span> : null}
            </div>
            <p className="eyebrow mt-5">{service.eyebrow}</p>
            <h1 className="display-title mt-2 text-4xl sm:text-5xl">{service.name}</h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-[#536078]">{service.description}</p>

            {!available ? <div className="mt-7 rounded-3xl border border-[#F0CAA4] bg-[#FFF8ED] p-5"><div className="flex items-start gap-3"><MapPin aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-signal" /><div><h2 className="font-display text-lg font-bold">Service currently unavailable in your area</h2><p className="mt-1 text-sm leading-6 text-[#765137]">This service is not bookable for {location.label}. Choose another Mysuru pincode to recheck.</p><Button variant="outline" size="sm" className="mt-4" onClick={openDialog}>Change service area</Button></div></div></div> : <div className="mt-7 flex items-center gap-3 rounded-2xl border border-[#B8DFC9] bg-[#F0FAF4] px-4 py-3 text-sm font-semibold text-[#315E44]"><Check aria-hidden="true" className="h-4 w-4" />Available for {location.city} {location.pincode}</div>}

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              <ScopeList title="What’s included" items={service.inclusions} positive />
              <ScopeList title="Not included" items={service.exclusions} />
            </div>

            <section className="mt-10 border-y border-[#DCE4EF] py-8"><h2 className="display-title text-2xl">Before the visit</h2><ul className="mt-4 grid gap-3 text-sm leading-6 text-[#536078] sm:grid-cols-2">{service.instructions.map((item) => <li key={item} className="flex gap-2"><Info aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-brand" />{item}</li>)}</ul></section>

            <ServiceReviews service={liveService} />

            {liveService.pricingType === "CUSTOM_QUOTE" ? <div className="mt-10"><QuoteRequestForm serviceId={liveService.id} serviceSlug={service.slug} serviceName={service.categoryName} customFields={liveService.customFields} available={available} /></div> : null}

            <section className="mt-10"><h2 className="display-title text-2xl">Questions about this service</h2><div className="mt-4 divide-y divide-[#DCE4EF] border-y border-[#DCE4EF]">{service.faqs.map((faq) => <details key={faq.question} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-display font-bold"><span>{faq.question}</span><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#EDF2F8] text-brand transition group-open:rotate-90"><ChevronRight aria-hidden="true" className="h-4 w-4" /></span></summary><p className="max-w-2xl pt-3 text-sm leading-6 text-[#56637B]">{faq.answer}</p></details>)}</div></section>
          </div>

          <aside className="surface-card top-28 p-5 lg:sticky sm:p-6" aria-label="Book this service">
            {liveService.pricingType === "FIXED" ? (
              <>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[#718098]">Your service</p>
                <div className="mt-1 flex items-end gap-2"><output aria-label="Estimated service total" aria-live="polite" className="font-display text-3xl font-bold">{formatMoney(totalPaise)}</output>{liveService.originalPricePaise && !selectedVariant ? <span className="pb-1 text-sm text-[#7D889B] line-through">{formatMoney(liveService.originalPricePaise)}</span> : null}</div>
                <p className="mt-1 text-xs leading-5 text-[#68758C]">Estimated total. Live availability, tax and price are revalidated by WhyX at checkout.</p>

                {liveService.variants.length ? <fieldset className="mt-6"><legend className="text-sm font-bold">Choose a service option</legend><div className="mt-3 space-y-2">{liveService.variants.map((variant) => <label key={variant.id} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition", selectedVariantId === variant.id ? "border-brand bg-[#EEF5FF]" : "border-[#D9E2ED] hover:border-[#9DB6DA]")}><input type="radio" name="variant" value={variant.id} checked={selectedVariantId === variant.id} onChange={() => setVariantId(variant.id)} className="h-4 w-4 accent-[#0153D6]" /><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{variant.name}</span><span className="block text-xs leading-5 text-[#647188]">{variant.detail}</span></span><span className="text-sm font-bold">{formatMoney(variant.pricePaise)}</span></label>)}</div></fieldset> : null}

                {liveService.addons.length ? <fieldset className="mt-6"><legend className="text-sm font-bold">Useful add-ons</legend><div className="mt-3 space-y-3">{liveService.addons.map((addon) => { const quantity = addonQuantities[addon.id] ?? 0; return <div key={addon.id} className="rounded-2xl border border-[#D9E2ED] p-3"><div className="flex justify-between gap-3"><div><p className="text-sm font-bold">{addon.name}</p><p className="mt-0.5 text-xs leading-5 text-[#647188]">{addon.description}</p></div><span className="text-sm font-bold">+{formatMoney(addon.pricePaise)}</span></div><div className="mt-3 flex items-center justify-end gap-2"><button type="button" disabled={quantity === 0} onClick={() => setAddonQuantities((current) => ({ ...current, [addon.id]: Math.max(0, quantity - 1) }))} aria-label={`Remove one ${addon.name}`} className="grid h-8 w-8 place-items-center rounded-full border border-[#C9D5E5] disabled:opacity-40"><Minus aria-hidden="true" className="h-3.5 w-3.5" /></button><span className="w-5 text-center text-sm font-bold">{quantity}</span><button type="button" disabled={quantity >= addon.maxQuantity} onClick={() => setAddonQuantities((current) => ({ ...current, [addon.id]: quantity + 1 }))} aria-label={`Add one ${addon.name}`} className="grid h-8 w-8 place-items-center rounded-full border border-[#C9D5E5] disabled:opacity-40"><Plus aria-hidden="true" className="h-3.5 w-3.5" /></button></div></div>; })}</div></fieldset> : null}

                <Button size="lg" className="mt-6 w-full" disabled={!available} onClick={() => addToCart(true)}>Book this service <ArrowRight aria-hidden="true" className="h-4 w-4" /></Button>
                <Button variant="outline" size="lg" className="mt-2 w-full" disabled={!available} onClick={() => addToCart(false)}><ShoppingBag aria-hidden="true" className="h-4 w-4" />Add to cart</Button>
              </>
            ) : (
              <>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF2FF] text-brand"><MessageSquareText aria-hidden="true" className="h-5 w-5" /></span>
                <p className="eyebrow mt-5">Quote-led service</p><h2 className="display-title mt-2 text-2xl">The price follows the real scope.</h2><p className="mt-3 text-sm leading-6 text-[#56637A]">Send photos and details for manager review. You can accept or reject the itemised quotation before a booking is created.</p>
                <a href="#quote-form" className={buttonClassName("primary", "lg", "mt-6 w-full")}>Request a quote <ArrowRight aria-hidden="true" className="h-4 w-4" /></a>
              </>
            )}
            <div className="mt-5 border-t border-[#DEE5EF] pt-5"><p className="flex gap-2 text-xs leading-5 text-[#5E6B82]"><ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span><strong className="text-ink">WhyX service promise</strong><br />{service.warranty}</span></p></div>
          </aside>
        </div>
      </div>

      <section className="border-t border-[#DCE4EF] bg-white py-14 sm:py-18"><div className="page-shell"><div className="flex items-end justify-between gap-4"><div><p className="eyebrow">Also useful</p><h2 className="display-title mt-2 text-3xl">Other help for your home</h2></div><Link href="/services" className={buttonClassName("outline", "sm", "hidden sm:inline-flex")}>All services <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div><div className="mt-7 grid gap-5 md:grid-cols-3">{related.map((item) => <ServiceCard key={item.id} service={item} compact />)}</div></div></section>

      <div className="fixed inset-x-3 bottom-[78px] z-40 rounded-2xl border border-[#D8E1ED] bg-white p-2 shadow-float md:hidden">
        {liveService.pricingType === "FIXED" ? <Button className="w-full" disabled={!available} onClick={() => addToCart(true)}>{formatMoney(totalPaise)} · Book now <ArrowRight aria-hidden="true" className="h-4 w-4" /></Button> : <a href="#quote-form" className={buttonClassName("primary", "md", "w-full")}>Request a quote <ArrowRight aria-hidden="true" className="h-4 w-4" /></a>}
      </div>
    </>
  );
}

function ScopeList({ title, items, positive = false }: { title: string; items: string[]; positive?: boolean }) {
  return <div className="rounded-3xl border border-[#DCE4EF] bg-white p-5"><h2 className="font-display text-lg font-bold">{title}</h2><ul className="mt-4 space-y-3 text-sm leading-5 text-[#56637B]">{items.map((item) => <li key={item} className="flex gap-2">{positive ? <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <X aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#A24B27]" />}{item}</li>)}</ul></div>;
}

function ServiceReviews({ service }: { service: Service }) {
  const reviews = service.reviews ?? [];
  if (!service.reviewCount) return null;
  return (
    <section className="mt-10 border-b border-[#DCE4EF] pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Customer ratings</p>
          <h2 className="display-title mt-2 text-2xl">Reviews for {service.name}</h2>
        </div>
        <div className="inline-flex w-fit items-center gap-3 rounded-2xl border border-[#DCE4EF] bg-white px-4 py-3">
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#1F7A3F] px-2.5 py-1 text-sm font-extrabold text-white">
            {service.rating}
            <Star aria-hidden="true" className="h-3.5 w-3.5 fill-white text-white" />
          </span>
          <span className="text-sm font-bold text-[#536078]">{service.reviewCount} review{service.reviewCount === 1 ? "" : "s"}</span>
        </div>
      </div>
      {reviews.length ? (
        <div className="mt-5 divide-y divide-[#E3EAF3] border-y border-[#E3EAF3]">
          {reviews.map((review) => (
            <article key={review.id} className="py-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#1F7A3F] px-2 py-0.5 text-xs font-extrabold text-white">
                  {review.rating}
                  <Star aria-hidden="true" className="h-3 w-3 fill-white text-white" />
                </span>
                <p className="text-sm font-extrabold text-ink">{review.customerName}</p>
                <time className="text-xs text-[#7A879A]">{formatReviewDate(review.createdAt)}</time>
              </div>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-[#536078]">{review.comment}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-[#647188]">Approved ratings are available. Written comments will appear after moderation.</p>
      )}
    </section>
  );
}

function formatReviewDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}
