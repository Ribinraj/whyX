import type { Metadata } from "next";
import { MediaInventoryConsole } from "@/components/administration/media-inventory-console";

export const metadata: Metadata = { title: "Media inventory" };

export default function MediaInventoryPage() {
  return <MediaInventoryConsole />;
}
