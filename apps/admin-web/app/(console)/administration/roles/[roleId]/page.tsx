import type { Metadata } from "next";
import { RoleDetailConsole } from "@/components/administration/roles-console";

export const metadata: Metadata = { title: "Role detail" };

export default async function RoleDetailPage({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return <RoleDetailConsole roleId={roleId} />;
}
