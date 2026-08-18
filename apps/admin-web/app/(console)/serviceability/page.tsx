import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { serviceabilityConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Pincode serviceability" };

export default function ServiceabilityPage() {
  return <ResourceSurface config={serviceabilityConfig} />;
}
