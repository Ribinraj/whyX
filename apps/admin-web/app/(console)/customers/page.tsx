import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { customerConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return <ResourceSurface config={customerConfig} />;
}
