import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { auditConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Audit event" };

export default async function AuditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceRecordPage config={auditConfig} mode="view" resourceId={id} backHref="/audit" backLabel="Back to audit trail" />;
}
