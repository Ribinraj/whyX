import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { serviceConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "New service" };

export default function NewServicePage() {
  return <ResourceRecordPage config={serviceConfig} mode="create" backHref="/catalogue/services" backLabel="Back to services" />;
}
