"use client";

import { CalendarClock, Home, MapPin, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocation } from "@/components/location/location-provider";
import { cn } from "@/lib/cn";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/bookings", label: "Bookings", icon: CalendarClock },
  { href: "/account", label: "Account", icon: UserRound }
];

export function MobileNav() {
  const pathname = usePathname();
  const { openDialog } = useLocation();
  return (
    <nav aria-label="Mobile navigation" className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-white/15 bg-ink px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 text-white shadow-float md:hidden">
      <div className="grid grid-cols-5">
        {items.slice(0, 2).map((item) => <MobileLink key={item.href} {...item} active={item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)} />)}
        <button type="button" onClick={openDialog} className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-white/70 hover:bg-white/10 hover:text-white"><MapPin aria-hidden="true" className="h-[18px] w-[18px]" /><span className="text-[0.6rem] font-semibold">Location</span></button>
        {items.slice(2).map((item) => <MobileLink key={item.href} {...item} active={pathname.startsWith(item.href)} />)}
      </div>
    </nav>
  );
}

function MobileLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
  return <Link href={href} className={cn("flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl transition", active ? "bg-white text-ink" : "text-white/70 hover:bg-white/10 hover:text-white")}><Icon aria-hidden="true" className="h-[18px] w-[18px]" /><span className="text-[0.6rem] font-semibold">{label}</span></Link>;
}
