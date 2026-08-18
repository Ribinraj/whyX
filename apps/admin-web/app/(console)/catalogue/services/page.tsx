import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { serviceConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return <ResourceSurface config={serviceConfig} />;
}
