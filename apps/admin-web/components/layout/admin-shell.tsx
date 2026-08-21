"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpenCheck,
  Boxes,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  FileClock,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  MessageSquareText,
  ScrollText,
  Settings,
  ShieldCheck,
  Star,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ActionMenu } from "@/components/ui/action-menu";
import { API_BASE_URL } from "@/lib/api";
import { cn, initials, titleCase } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: string;
}

const navigation: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Control room",
    items: [
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard.view" },
      { label: "Bookings", href: "/bookings", icon: ClipboardList, permission: "bookings.read" },
      { label: "Reviews", href: "/reviews", icon: Star, permission: "bookings.read" },
      { label: "Quote requests", href: "/quotes", icon: MessageSquareText, permission: "quotes.read" },
    ],
  },
  {
    label: "Service setup",
    items: [
      { label: "Catalogue", href: "/catalogue/categories", icon: Boxes, permission: "catalogue.read" },
      { label: "Serviceability", href: "/serviceability", icon: MapPinned, permission: "locations.read" },
    ],
  },
  {
    label: "People & money",
    items: [
      { label: "Workforce", href: "/workforce", icon: BriefcaseBusiness, permission: "workforce.read" },
      { label: "Customers", href: "/customers", icon: Users, permission: "customers.read" },
      { label: "Payments", href: "/payments", icon: CircleDollarSign, permission: "payments.read" },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Notifications", href: "/notifications", icon: Bell, permission: "notifications.read" },
      { label: "Administration", href: "/administration/roles", icon: ShieldCheck, permission: "users.read" },
      { label: "Audit trail", href: "/audit", icon: ScrollText, permission: "audit.read" },
      { label: "Settings", href: "/settings", icon: Settings, permission: "settings.read" },
    ],
  },
];

const pageLabels: Record<string, string> = {
  dashboard: "Operations overview",
  bookings: "Service bookings",
  reviews: "Review moderation",
  quotes: "Quote requests",
  catalogue: "Service catalogue",
  serviceability: "Pincode serviceability",
  workforce: "Workforce",
  customers: "Customers",
  payments: "Payments",
  notifications: "Notifications",
  users: "Users & roles",
  administration: "Administration & access",
  audit: "Audit trail",
  settings: "Settings",
};

function BrandLockup() {
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      aria-label="WhyX Operations home"
    >
      <div className="flex h-10 w-[6.8rem] items-center justify-center overflow-hidden rounded-[11px] bg-white px-2 shadow-lg shadow-black/10">
        <Image
          src="/brand/whyx-wordmark.png"
          alt="WhyX"
          width={920}
          height={330}
          className="h-auto w-full"
          priority
        />
      </div>
      <div>
        <p className="font-heading text-[11px] font-bold uppercase tracking-[0.08em] text-white">Operations</p>
        <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-blue-200/65">Control room</p>
      </div>
    </Link>
  );
}

function NavigationContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { can } = useAuth();

  return (
    <nav className="mt-8 flex-1 space-y-7" aria-label="Primary navigation">
      {navigation.map((group) => {
        const visible = group.items.filter((item) => can(item.permission));
        if (visible.length === 0) return null;
        return (
          <div key={group.label}>
            <p className="px-3 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-blue-200/55">
              {group.label}
            </p>
            <div className="mt-2 space-y-1">
              {visible.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`) ||
                  (item.href.startsWith("/catalogue") && pathname.startsWith("/catalogue")) ||
                  (item.href.startsWith("/administration") && pathname.startsWith("/administration"));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
                      active
                        ? "bg-white text-ink shadow-sm"
                        : "text-blue-100/75 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        active ? "text-brand-500" : "text-blue-200/65 group-hover:text-signal-500",
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex-1">{item.label}</span>
                    {active ? <span className="h-1.5 w-1.5 rounded-full bg-signal-500" aria-hidden="true" /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (ready && !session) router.replace("/login");
  }, [ready, router, session]);

  useEffect(() => setMobileOpen(false), [pathname]);

  const currentLabel = useMemo(() => {
    const segment = pathname.split("/").filter(Boolean)[0] ?? "dashboard";
    return pageLabels[segment] ?? titleCase(segment);
  }, [pathname]);

  if (!ready || !session) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas" role="status" aria-label="Loading admin session">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-600">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand-500" />
          Preparing operations…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-canvas lg:pl-[16.5rem]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[16.5rem] flex-col overflow-y-auto bg-ink px-4 py-5 lg:flex">
        <BrandLockup />
        <NavigationContent />
        <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.055] p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-blue-100/75">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.1)]" />
            API connection target
          </div>
          <p className="mt-2 truncate font-mono text-[9px] text-blue-200/55" title={API_BASE_URL}>
            {API_BASE_URL}
          </p>
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 cursor-default bg-ink/55 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />
          <aside className="relative flex h-full w-[min(19rem,88vw)] flex-col overflow-y-auto bg-ink px-4 py-5 shadow-float">
            <div className="flex items-center justify-between gap-4">
              <BrandLockup />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-blue-100 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <NavigationContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <header className="sticky top-0 z-30 flex h-[4.5rem] items-center border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="mr-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
            <span className="hidden sm:inline">WhyX</span>
            <ChevronRight className="hidden h-3 w-3 sm:block" aria-hidden="true" />
            <span>Operations</span>
          </div>
          <p className="truncate text-sm font-extrabold tracking-[-0.02em] text-ink">{currentLabel}</p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link
            href="/notifications"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            aria-label="Open notifications"
          >
            <Bell className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full border-2 border-white bg-signal-500" />
          </Link>
          <div className="hidden h-7 w-px bg-slate-200 sm:block" />
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-ink text-xs font-extrabold text-white">
              {initials(session.user.name)}
            </div>
            <div className="hidden min-w-0 sm:block">
              <p className="max-w-36 truncate text-xs font-bold text-ink">{session.user.name}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-slate-400">
                {titleCase(session.user.role)}
              </p>
            </div>
            <ActionMenu
              label="Open account menu"
              actions={[
                {
                  label: "Security & roles",
                  icon: ShieldCheck,
                  onSelect: () => router.push("/users"),
                },
                {
                  label: "Sign out",
                  icon: LogOut,
                  onSelect: () => {
                    void signOut();
                    router.replace("/login");
                  },
                },
              ]}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-[100rem] overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
