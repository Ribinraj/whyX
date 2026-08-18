import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { notificationConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Notification delivery" };

export default function NotificationsPage() {
  return <ResourceSurface config={notificationConfig} />;
}
