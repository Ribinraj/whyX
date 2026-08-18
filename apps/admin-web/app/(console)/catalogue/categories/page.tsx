import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { categoryConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Service categories" };

export default function CategoriesPage() {
  return <ResourceSurface config={categoryConfig} />;
}
