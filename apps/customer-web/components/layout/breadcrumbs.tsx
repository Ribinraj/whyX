import { ChevronRight } from "lucide-react";
import Link from "next/link";

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#65728A]">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
            {index ? <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[#9AA5B8]" /> : null}
            {item.href ? <Link href={item.href} className="rounded hover:text-brand hover:underline hover:underline-offset-4">{item.label}</Link> : <span aria-current="page" className="text-ink">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
