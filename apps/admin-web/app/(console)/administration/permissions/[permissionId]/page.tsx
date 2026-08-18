import type { Metadata } from "next";
import { PermissionDetailConsole } from "@/components/administration/permissions-console";

export const metadata: Metadata = { title: "Permission detail" };

export default async function PermissionDetailPage({ params }: { params: Promise<{ permissionId: string }> }) {
  const { permissionId } = await params;
  return <PermissionDetailConsole permissionId={permissionId} />;
}
