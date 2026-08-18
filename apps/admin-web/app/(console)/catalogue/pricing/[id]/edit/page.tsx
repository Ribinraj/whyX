import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { pricingConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Edit pricing option" };

export default async function EditPricingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceRecordPage config={pricingConfig} mode="edit" resourceId={id} backHref="/catalogue/pricing" backLabel="Back to pricing" />;
}
