import type { Metadata } from "next";
import { ServiceEditor } from "@/components/catalogue-admin/service-editor";

export const metadata: Metadata = { title: "Service editor" };

export default async function ServiceEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ServiceEditor serviceId={id} />;
}
