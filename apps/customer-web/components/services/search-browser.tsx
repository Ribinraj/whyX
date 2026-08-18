"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ServiceCard } from "@/components/services/service-card";
import { useCatalogue } from "@/components/services/catalogue-provider";
import { ServiceGridSkeleton } from "@/components/ui/skeletons";
import { StatePanel } from "@/components/ui/state-panel";

export function SearchBrowser() {
  const searchParams = useSearchParams();
  const initial = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initial);
  const { services, loading, error, refetch } = useCatalogue();
  const normalized = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!normalized) return services;
    return services.filter((service) => [service.name, service.categoryName, service.shortDescription, ...service.keywords].join(" ").toLowerCase().includes(normalized));
  }, [services, normalized]);

  return (
    <div className="page-shell py-8 sm:py-12">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Search" }]} />
      <div className="mx-auto mt-8 max-w-3xl text-center"><p className="eyebrow">Search WhyX</p><h1 className="display-title mt-2 text-4xl sm:text-5xl">What does your home need?</h1><p className="mt-3 text-sm leading-6 text-[#56637B]">Search by problem, appliance or trade. Try “leaking tap”, “switch”, “washing machine” or “deep clean”.</p></div>
      <div className="mx-auto mt-7 max-w-3xl rounded-[1.35rem] border border-[#C8D5E7] bg-white p-2 shadow-card transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/20">
        <label htmlFor="service-search" className="sr-only">Search services</label>
        <div className="flex items-center gap-2"><Search aria-hidden="true" className="ml-3 h-5 w-5 text-brand" /><input id="service-search" autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#78859B] focus-visible:outline-none" placeholder="Try “washing machine repair”" />{query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="grid h-10 w-10 place-items-center rounded-full text-[#68758D] hover:bg-[#EDF2F8] hover:text-ink"><X aria-hidden="true" className="h-4 w-4" /></button> : null}</div>
      </div>

      <div className="mt-10">
        {error ? <StatePanel type="error" title="Search is unavailable" description={error} actionLabel="Try again" onAction={() => void refetch()} /> : loading ? <ServiceGridSkeleton /> : results.length ? <><p className="mb-5 text-sm font-semibold text-[#5E6B82]">{normalized ? `${results.length} result${results.length === 1 ? "" : "s"} for “${query.trim()}”` : `${results.length} services to explore`}</p><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{results.map((service) => <ServiceCard key={service.id} service={service} />)}</div></> : <StatePanel type="empty" title={`No result for “${query.trim()}”`} description="Try a simpler problem or browse all five WhyX service categories." actionLabel="Clear search" onAction={() => setQuery("")} />}
      </div>
    </div>
  );
}
