import type { Metadata } from "next";
import { EmployeeEditor } from "@/components/workforce-admin/employee-editor";

export const metadata: Metadata = { title: "Workforce professional" };

export default async function WorkforceProfessionalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EmployeeEditor employeeId={id} />;
}
