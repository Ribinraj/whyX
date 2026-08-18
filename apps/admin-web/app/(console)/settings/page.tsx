import type { Metadata } from "next";
import { SettingsConsole } from "@/components/settings/settings-console";

export const metadata: Metadata = { title: "Application settings" };

export default function SettingsPage() {
  return <SettingsConsole />;
}
