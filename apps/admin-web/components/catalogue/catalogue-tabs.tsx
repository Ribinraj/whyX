"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers3, PackageOpen, Tags } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/catalogue/categories", label: "Categories", icon: Layers3 },
  { href: "/catalogue/services", label: "Services", icon: PackageOpen },
  { href: "/catalogue/pricing", label: "Variants & add-ons", icon: Tags },
];

export function CatalogueTabs() {
  const pathname = usePathname();
  return (
    <nav className="mb-5 flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-panel" aria-label="Catalogue sections">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              active ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink",
            )}
          >
            <tab.icon className="h-3.5 w-3.5" aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
