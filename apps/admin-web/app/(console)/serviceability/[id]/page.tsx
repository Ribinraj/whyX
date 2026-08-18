import type { Metadata } from "next";
import { PincodeEditor } from "@/components/catalogue-admin/pincode-editor";

export const metadata: Metadata = { title: "Pincode serviceability" };

export default async function PincodeServiceabilityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PincodeEditor pincodeId={id} />;
}
