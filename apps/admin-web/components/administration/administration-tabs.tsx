"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, Database, KeyRound, ShieldCheck, UsersRound } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/administration/roles", label: "Roles", icon: ShieldCheck, superAdmin: true },
  { href: "/administration/permissions", label: "Permissions", icon: KeyRound, superAdmin: true },
  { href: "/administration/users", label: "User access", icon: UsersRound, superAdmin: true },
  { href: "/administration/media", label: "Media inventory", icon: Database, superAdmin: true },
  { href: "/administration/notification-templates", label: "Notification templates", icon: BellRing, superAdmin: false },
];

export function AdministrationTabs() {
  const pathname = usePathname();
  const { session, can } = useAuth();
  const visibleTabs = tabs.filter((tab) =>
    tab.superAdmin ? session?.user.role === "SUPER_ADMIN" : can("notifications.manage"),
  );
  return (
    <nav
      className="mb-5 flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-panel"
      aria-label="Administration sections"
    >
      {visibleTabs.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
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
