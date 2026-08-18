import type { Metadata } from "next";
import { PaymentDetailPage } from "@/components/operations-detail/payment-detail-page";

export const metadata: Metadata = { title: "Payment detail" };

export default async function PaymentOperationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaymentDetailPage paymentId={id} />;
}
