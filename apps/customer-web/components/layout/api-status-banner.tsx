"use client";

import { DataSourceNotice } from "@/components/ui/data-source-notice";
import { useCatalogue } from "@/components/services/catalogue-provider";

export function ApiStatusBanner() {
  const { notice, loading } = useCatalogue();
  return <DataSourceNotice notice={loading ? undefined : notice} />;
}
