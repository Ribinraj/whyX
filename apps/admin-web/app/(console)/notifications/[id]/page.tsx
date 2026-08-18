import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { notificationConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Notification delivery" };

export default async function NotificationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceRecordPage config={notificationConfig} mode="view" resourceId={id} backHref="/notifications" backLabel="Back to notifications" />;
}
