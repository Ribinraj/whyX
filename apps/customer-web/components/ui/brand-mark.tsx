import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function BrandMark({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="WhyX home" className={cn("inline-flex items-center gap-2 rounded-lg", className)}>
      <span className="relative h-8 w-[92px] overflow-hidden">
        <Image
          src="/images/whyx-logo.png"
          alt="WhyX"
          fill
          priority
          className={cn("object-contain object-left", inverse && "brightness-0 invert")}
        />
      </span>
      <span className={cn("hidden border-l pl-2 text-[0.62rem] font-bold uppercase leading-tight tracking-[0.14em] sm:block", inverse ? "border-white/25 text-white/65" : "border-ink/15 text-[#5E6A83]")}>Home<br />services</span>
    </Link>
  );
}
