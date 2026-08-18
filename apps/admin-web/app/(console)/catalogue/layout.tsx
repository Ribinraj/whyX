import type { ReactNode } from "react";
import { CatalogueTabs } from "@/components/catalogue/catalogue-tabs";

export default function CatalogueLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <CatalogueTabs />
      {children}
    </div>
  );
}
