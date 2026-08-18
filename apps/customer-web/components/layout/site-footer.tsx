import { Clock3, Mail, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";

const services = [
  ["Home Cleaning", "/services/home-cleaning"],
  ["Plumbing", "/services/plumbing"],
  ["Electrical", "/services/electrical-services"],
  ["Furniture Repairs", "/services/furniture-repairs"],
  ["Appliance Repairs", "/services/home-appliance-repairs"]
];

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-ink pb-24 text-white md:pb-0">
      <div className="page-shell grid gap-10 py-14 md:grid-cols-[1.25fr_0.75fr_0.75fr]">
        <div>
          <BrandMark inverse />
          <p className="mt-5 max-w-sm text-sm leading-6 text-white/65">WhyX coordinates verified home services across Mysuru, with clear scope, visible progress and local support.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-white/75">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-2"><ShieldCheck aria-hidden="true" className="h-4 w-4 text-signal" />Verified professionals</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-2"><Clock3 aria-hidden="true" className="h-4 w-4 text-signal" />Tracked visits</span>
          </div>
        </div>
        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.16em] text-white/50">Services</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {services.map(([name, href]) => <li key={href}><Link href={href} className="rounded text-white/80 transition hover:text-white hover:underline hover:underline-offset-4">{name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.16em] text-white/50">Mysuru desk</h2>
          <ul className="mt-4 space-y-4 text-sm leading-5 text-white/75">
            <li className="flex gap-2"><MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-signal" />Mysuru, Karnataka<br />India 570001</li>
            <li className="flex gap-2"><Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-signal" /><a href="mailto:support@whyx.in" className="hover:text-white">support@whyx.in</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-shell flex flex-col gap-3 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} WhyX Home Services. All rights reserved.</p>
          <div className="flex gap-5"><Link href="/privacy" className="hover:text-white">Privacy</Link><Link href="/terms" className="hover:text-white">Terms</Link><Link href="/services" className="hover:text-white">Service areas</Link></div>
        </div>
      </div>
    </footer>
  );
}
