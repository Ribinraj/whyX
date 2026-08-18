import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { workforceConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Workforce" };

export default function WorkforcePage() {
  return <ResourceSurface config={workforceConfig} />;
}
