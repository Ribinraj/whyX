"use client";

import { SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ServiceCard } from "@/components/services/service-card";
import { useCatalogue } from "@/components/services/catalogue-provider";
import { useLocation } from "@/components/location/location-provider";
import { ServiceGridSkeleton } from "@/components/ui/skeletons";
import { StatePanel } from "@/components/ui/state-panel";
import { cn } from "@/lib/cn";

type PriceFilter = "ALL" | "FIXED" | "CUSTOM_QUOTE";

export function ServicesBrowser() {
  const { services, categories, loading, error, refetch } = useCatalogue();
  const { location, openDialog } = useLocation();
  const [category, setCategory] = useState("all");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("ALL");

  const filtered = useMemo(() => services.filter((service) => (category === "all" || service.categorySlug === category) && (priceFilter === "ALL" || service.pricingType === priceFilter)), [services, category, priceFilter]);

  return (
    <div className="page-shell py-8 sm:py-12">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Services" }]} />
      <div className="mt-7 grid gap-6 border-b border-[#DDE5F0] pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div><p className="eyebrow">WhyX catalogue</p><h1 className="display-title mt-2 text-4xl sm:text-5xl">Find the right help for the job.</h1><p className="mt-4 max-w-2xl text-sm leading-6 text-[#56637B]">Every bookable service shows its scope, starting price and coverage before checkout. Custom work begins with a no-obligation request.</p></div>
        <button type="button" onClick={openDialog} className="rounded-2xl border border-[#D6E0ED] bg-white px-4 py-3 text-left shadow-sm transition hover:border-brand"><span className="block text-[0.65rem] font-bold uppercase tracking-[0.13em] text-[#718098]">Showing availability for</span><span className="mt-0.5 block text-sm font-bold text-ink">{location.label}</span></button>
      </div>

      <div className="sticky top-[68px] z-20 -mx-4 border-b border-[#DDE5F0] bg-canvas/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-6">
        <div className="hide-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <span className="mr-1 inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#647188]"><SlidersHorizontal aria-hidden="true" className="h-4 w-4" />Filter</span>
          <FilterButton active={category === "all"} onClick={() => setCategory("all")}>All services</FilterButton>
          {categories.map((item) => <FilterButton key={item.id} active={category === item.slug} onClick={() => setCategory(item.slug)}>{item.name}</FilterButton>)}
          <span className="mx-1 h-7 w-px shrink-0 bg-[#D6DEEA]" />
          <FilterButton active={priceFilter === "FIXED"} onClick={() => setPriceFilter(priceFilter === "FIXED" ? "ALL" : "FIXED")}>Fixed price</FilterButton>
          <FilterButton active={priceFilter === "CUSTOM_QUOTE"} onClick={() => setPriceFilter(priceFilter === "CUSTOM_QUOTE" ? "ALL" : "CUSTOM_QUOTE")}>Custom quote</FilterButton>
        </div>
      </div>

      {!location.serviceable ? <StatePanel type="unavailable" title="Service currently unavailable in your area" description="The catalogue remains visible for planning, but checkout is held until you select a supported Mysuru pincode." actionLabel="Choose another area" onAction={openDialog} /> : null}
      <div className={!location.serviceable ? "mt-10 opacity-80" : ""}>
        {error ? <StatePanel type="error" title="The catalogue could not be loaded" description={error} actionLabel="Try again" onAction={() => void refetch()} /> : loading ? <ServiceGridSkeleton /> : filtered.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{filtered.map((service) => <ServiceCard key={service.id} service={service} />)}</div> : <StatePanel type="empty" title="No services match these filters" description="Clear a filter or choose another category to see available WhyX services." actionLabel="Clear filters" onAction={() => { setCategory("all"); setPriceFilter("ALL"); }} />}
      </div>
    </div>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={cn("min-h-9 shrink-0 rounded-full border px-4 text-xs font-bold transition", active ? "border-ink bg-ink text-white" : "border-[#D2DCE9] bg-white text-[#46536B] hover:border-brand hover:text-brand")}>{children}</button>;
}
