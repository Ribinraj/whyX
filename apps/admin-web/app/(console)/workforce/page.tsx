import type { Metadata } from "next";
import { WorkforcePage as WorkforceAdminPage } from "@/components/workforce-admin/workforce-page";

export const metadata: Metadata = { title: "Workforce" };

export default function WorkforcePage() {
  return <WorkforceAdminPage />;
}
