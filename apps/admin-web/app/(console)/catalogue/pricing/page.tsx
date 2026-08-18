import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { pricingConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Variants & add-ons" };

export default function PricingPage() {
  return <ResourceSurface config={pricingConfig} />;
}
