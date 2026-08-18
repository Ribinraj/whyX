import { ArrowUpRight, Clock3, IndianRupee, MessageSquareText, Star } from "lucide-react";
import Link from "next/link";
import { ServiceImage } from "@/components/ui/service-image";
import { buttonClassName } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import type { Service } from "@/lib/types";

export function ServiceCard({ service, compact = false }: { service: Service; compact?: boolean }) {
  return (
    <article className="service-docket group flex h-full flex-col overflow-hidden rounded-3xl border border-[#DDE5F0] bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:border-[#BBCBE2] hover:shadow-float">
      <Link href={`/services/${service.slug}`} className="relative block" aria-label={`View ${service.name}`}>
        <ServiceImage src={service.image} alt={`${service.name} by WhyX`} className={compact ? "h-44" : "h-52"} />
        <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/90 px-3 py-1.5 text-[0.65rem] font-extrabold uppercase tracking-[0.13em] text-ink shadow-sm backdrop-blur">
          {service.pricingType === "FIXED" ? "Fixed price" : "Custom quote"}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5 pl-7">
        <div className="flex items-center gap-3 text-xs font-semibold text-[#5E6A80]">
          {service.reviewCount > 0 ? <><span className="inline-flex items-center gap-1 text-ink"><Star aria-hidden="true" className="h-3.5 w-3.5 fill-signal text-signal" />{service.rating}</span><span>{service.reviewCount} reviews</span></> : null}
          {service.durationMinutes ? <span className="inline-flex items-center gap-1"><Clock3 aria-hidden="true" className="h-3.5 w-3.5" />{Math.round(service.durationMinutes / 60 * 10) / 10} hr</span> : null}
        </div>
        <h3 className="display-title mt-3 text-xl">{service.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#536078]">{service.shortDescription}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <span className="block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#718097]">{service.pricingType === "FIXED" ? "Starts at" : "Reviewed by WhyX"}</span>
            <span className="mt-0.5 inline-flex items-center gap-1 font-display text-lg font-bold text-ink">
              {service.pricingType === "FIXED" && service.pricePaise ? formatMoney(service.pricePaise) : <><MessageSquareText aria-hidden="true" className="h-4 w-4 text-brand" />Free request</>}
            </span>
          </div>
          <Link href={`/services/${service.slug}`} className={buttonClassName("outline", "icon")} aria-label={`Open ${service.name}`}>
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function PriceCue({ service }: { service: Service }) {
  return service.pricingType === "FIXED" ? <IndianRupee aria-hidden="true" className="h-4 w-4" /> : <MessageSquareText aria-hidden="true" className="h-4 w-4" />;
}
