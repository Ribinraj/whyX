import type { Metadata } from "next";
import { NotificationTemplatesConsole } from "@/components/administration/notification-templates-console";

export const metadata: Metadata = { title: "Notification templates" };

export default function NotificationTemplatesPage() {
  return <NotificationTemplatesConsole />;
}
