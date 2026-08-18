import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { auditConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Audit trail" };

export default function AuditPage() {
  return <ResourceSurface config={auditConfig} />;
}
