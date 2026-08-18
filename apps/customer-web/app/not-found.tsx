import { ArrowLeft, Search } from "lucide-react";
import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";

export default function NotFound() {
  return <div className="page-shell py-20 text-center"><p className="font-display text-8xl font-semibold tracking-[-0.08em] text-[#D7E3F4]">404</p><h1 className="display-title -mt-3 text-4xl">This address is outside the docket.</h1><p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#59667D]">The page may have moved, or the service link is incomplete. Search WhyX or return home.</p><div className="mt-7 flex flex-wrap justify-center gap-2"><Link href="/" className={buttonClassName("outline", "lg")}><ArrowLeft aria-hidden="true" className="h-4 w-4" />WhyX home</Link><Link href="/search" className={buttonClassName("primary", "lg")}><Search aria-hidden="true" className="h-4 w-4" />Search services</Link></div></div>;
}
