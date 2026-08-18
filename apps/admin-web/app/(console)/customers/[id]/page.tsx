import type { Metadata } from "next";
import { CustomerDetailPage } from "@/components/operations-detail/customer-detail-page";

export const metadata: Metadata = { title: "Customer operations" };

export default async function CustomerOperationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerDetailPage customerId={id} />;
}
