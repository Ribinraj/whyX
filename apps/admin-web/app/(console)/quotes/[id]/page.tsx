import type { Metadata } from "next";
import { QuoteDetailPage } from "@/components/quotes/quote-detail-page";

export const metadata: Metadata = { title: "Quote request" };

export default async function QuoteRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuoteDetailPage quoteId={id} />;
}
