import type { Metadata } from "next";
import { PermissionsConsole } from "@/components/administration/permissions-console";

export const metadata: Metadata = { title: "Administration permissions" };

export default function PermissionsPage() {
  return <PermissionsConsole />;
}
