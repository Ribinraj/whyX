import type { Metadata } from "next";
import { OperationsDashboard } from "@/components/dashboard/operations-dashboard";

export const metadata: Metadata = { title: "Operations overview" };

export default function DashboardPage() {
  return <OperationsDashboard />;
}
