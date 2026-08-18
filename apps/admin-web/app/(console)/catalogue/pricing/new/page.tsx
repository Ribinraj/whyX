import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { pricingConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "New pricing option" };

export default function NewPricingPage() {
  return <ResourceRecordPage config={pricingConfig} mode="create" backHref="/catalogue/pricing" backLabel="Back to pricing" />;
}
