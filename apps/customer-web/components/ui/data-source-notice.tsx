import { DatabaseZap } from "lucide-react";

export function DataSourceNotice({ notice }: { notice?: string }) {
  if (!notice) return null;
  return (
    <div role="status" className="border-y border-[#BED1EE] bg-[#EAF2FF] text-[#12366F]">
      <div className="page-shell flex items-start gap-2 py-2 text-xs leading-5 sm:items-center">
        <DatabaseZap aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
        <span><strong>Review data:</strong> {notice}</span>
      </div>
    </div>
  );
}
