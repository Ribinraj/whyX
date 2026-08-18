import type { ReactNode } from "react";
import { AdministrationTabs } from "@/components/administration/administration-tabs";

export default function AdministrationLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <AdministrationTabs />
      {children}
    </div>
  );
}
