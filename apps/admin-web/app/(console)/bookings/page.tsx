import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { bookingConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Service bookings" };

export default function BookingsPage() {
  return <ResourceSurface config={bookingConfig} />;
}
