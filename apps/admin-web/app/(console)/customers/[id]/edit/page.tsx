import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { customerConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Edit customer" };

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceRecordPage config={customerConfig} mode="edit" resourceId={id} backHref={`/customers/${id}`} backLabel="Back to customer" />;
}
