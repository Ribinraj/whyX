import type { Metadata } from "next";
import { ResourceSurface } from "@/components/data/resource-surface";
import { userConfig } from "@/lib/resource-configs";

export const metadata: Metadata = { title: "System users & roles" };

export default function UsersPage() {
  return <ResourceSurface config={userConfig} />;
}
