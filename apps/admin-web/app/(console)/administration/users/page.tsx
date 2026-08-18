import type { Metadata } from "next";
import { UserAccessConsole } from "@/components/administration/user-access-console";

export const metadata: Metadata = { title: "System-user access" };

export default function UserAccessPage() {
  return <UserAccessConsole />;
}
