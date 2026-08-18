"use client";

import { ChevronDown, Search, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonClassName } from "@/components/ui/button";
import { useCart } from "@/components/cart/cart-provider";
import { useLocation } from "@/components/location/location-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/cn";

const navItems = [
  { href: "/services", label: "Services" },
  { href: "/bookings", label: "Bookings" },
  { href: "/account", label: "Account" }
];

export function SiteHeader() {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { location, openDialog } = useLocation();
  const { profile } = useAuth();

  return (
    <>
      <div className="bg-ink text-white">
        <div className="page-shell flex min-h-8 items-center justify-between gap-4 py-1.5 text-[0.68rem] font-semibold tracking-wide">
          <p>Verified home service in Mysuru</p>
          <p className="hidden text-white/65 sm:block">Support · Every day, 8 AM–8 PM</p>
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-[#DDE4EE] bg-white/95 backdrop-blur-xl">
        <div className="page-shell flex min-h-[68px] items-center gap-3">
          <BrandMark className="mr-auto" />
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className={cn("rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-[#EDF2FA]", pathname.startsWith(item.href) ? "bg-[#E7F0FF] text-brand" : "text-[#34415B]")}>{item.label}</Link>
            ))}
          </nav>
          <button type="button" onClick={openDialog} className="hidden max-w-[220px] items-center gap-2 rounded-full border border-[#D2DCEB] bg-[#F9FBFE] px-3 py-2 text-left transition hover:border-brand hover:bg-[#EDF4FF] sm:flex" aria-label={`Change service area, currently ${location.label}`}>
            <span className={cn("h-2 w-2 shrink-0 rounded-full", location.serviceable ? "bg-success" : "bg-signal")} />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.6rem] font-bold uppercase tracking-[0.13em] text-[#718097]">Service area</span>
              <span className="block truncate text-xs font-bold text-ink">{location.city || location.label} {location.pincode}</span>
            </span>
            <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#66748C]" />
          </button>
          <Link href="/search" aria-label="Search WhyX services" className={buttonClassName("ghost", "icon", "hidden sm:inline-flex")}><Search aria-hidden="true" className="h-5 w-5" /></Link>
          <Link href="/cart" aria-label={`Cart with ${itemCount} ${itemCount === 1 ? "item" : "items"}`} className={buttonClassName("ghost", "icon", "relative")}>
            <ShoppingBag aria-hidden="true" className="h-5 w-5" />
            {itemCount ? <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-signal px-1 text-[0.65rem] font-extrabold text-ink">{itemCount}</span> : null}
          </Link>
          <Link href={profile ? "/account" : "/login"} className={buttonClassName("outline", "sm", "hidden sm:inline-flex")}>
            <UserRound aria-hidden="true" className="h-4 w-4" />
            {profile ? profile.name.split(" ")[0] : "Sign in"}
          </Link>
        </div>
      </header>
    </>
  );
}
