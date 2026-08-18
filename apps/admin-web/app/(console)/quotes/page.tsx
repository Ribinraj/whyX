import type { Metadata } from "next";
import { QuoteListPage } from "@/components/quotes/quote-list-page";

export const metadata: Metadata = { title: "Quote requests" };

export default function QuotesPage() {
  return <QuoteListPage />;
}
