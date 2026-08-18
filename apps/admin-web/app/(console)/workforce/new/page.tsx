import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { workforceConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "New service professional" };

export default function NewProfessionalPage() {
  return <ResourceRecordPage config={workforceConfig} mode="create" backHref="/workforce" backLabel="Back to workforce" />;
}
