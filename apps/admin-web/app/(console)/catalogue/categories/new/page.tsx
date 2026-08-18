import type { Metadata } from "next";
import { ResourceRecordPage } from "@/components/data/resource-record-page";
import { categoryConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "New service category" };

export default function NewCategoryPage() {
  return <ResourceRecordPage config={categoryConfig} mode="create" backHref="/catalogue/categories" backLabel="Back to categories" />;
}
