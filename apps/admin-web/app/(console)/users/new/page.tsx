import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { userConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "New system user" };

export default function NewSystemUserPage() {
  return <ResourceRecordPage config={userConfig} mode="create" backHref="/users" backLabel="Back to system users" />;
}
