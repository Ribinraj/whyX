import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { paymentConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return <ResourceSurface config={paymentConfig} />;
}
