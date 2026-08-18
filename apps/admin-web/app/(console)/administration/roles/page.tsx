import type { Metadata } from "next";
import { RolesConsole } from "@/components/administration/roles-console";

export const metadata: Metadata = { title: "Administration roles" };

export default function RolesPage() {
  return <RolesConsole />;
}
