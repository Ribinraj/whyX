"use client";

import Image from "next/image";
import { Wrench } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";

export function ServiceImage({ src, alt, className, priority = false }: { src: string; alt: string; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={cn("relative overflow-hidden bg-[#DDE8F8]", className)}>
      {failed ? (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,#fff_0,#e8eef8_34%,#ccdaef_100%)] text-brand">
          <div className="flex flex-col items-center gap-2">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white/85 shadow-sm"><Wrench aria-hidden="true" className="h-6 w-6" /></span>
            <span className="max-w-36 text-center text-xs font-bold text-ink/65">WhyX service image</span>
          </div>
        </div>
      ) : (
        <Image src={src} alt={alt} fill priority={priority} sizes="(max-width: 768px) 100vw, 45vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" onError={() => setFailed(true)} />
      )}
    </div>
  );
}
