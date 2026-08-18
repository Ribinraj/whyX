import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchBrowser } from "@/components/services/search-browser";

export const metadata: Metadata = { title: "Search home services", description: "Search WhyX home services in Mysuru by service, appliance or household problem.", robots: { index: false, follow: true } };

export default function SearchPage() {
  return <Suspense fallback={<div className="page-shell py-20 text-center text-sm text-[#5E6A80]">Opening service search…</div>}><SearchBrowser /></Suspense>;
}
