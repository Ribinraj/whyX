import type { Metadata } from "next";
import { QuoteDetailPage } from "@/components/quotes/quote-detail-page";

export const metadata: Metadata = {
  title: "Quotation request",
  description: "Review WhyX quotation messages, commercial revisions and linked bookings.",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuoteDetailPage quoteId={id} />;
}
