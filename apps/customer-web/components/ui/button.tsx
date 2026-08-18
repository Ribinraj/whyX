import { LoaderCircle } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-signal text-ink shadow-[0_8px_22px_rgba(248,121,9,0.25)] hover:bg-[#E96C00] active:bg-[#D96300]",
  secondary: "bg-brand text-white shadow-[0_8px_22px_rgba(1,83,214,0.2)] hover:bg-[#0048BD] active:bg-[#003C9F]",
  outline: "border border-[#C9D5E6] bg-white text-ink hover:border-brand hover:text-brand",
  ghost: "bg-transparent text-ink hover:bg-[#EAF0FA]",
  danger: "bg-[#B42318] text-white hover:bg-[#8F1B13]"
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 px-4 text-sm",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-6 text-[0.95rem]",
  icon: "h-11 w-11 p-0"
};

export function buttonClassName(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    sizes[size],
    className
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({ variant = "primary", size = "md", loading = false, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button className={buttonClassName(variant, size, className)} disabled={disabled || loading} {...props}>
      {loading ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
