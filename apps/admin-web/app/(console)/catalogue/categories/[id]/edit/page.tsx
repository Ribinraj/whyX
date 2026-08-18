import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { categoryConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "Edit service category" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceRecordPage config={categoryConfig} mode="edit" resourceId={id} backHref="/catalogue/categories" backLabel="Back to categories" />;
}
