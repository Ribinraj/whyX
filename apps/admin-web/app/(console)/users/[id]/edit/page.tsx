import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { userConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Edit system user" };

export default async function EditSystemUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceRecordPage config={userConfig} mode="edit" resourceId={id} backHref="/users" backLabel="Back to system users" />;
}
