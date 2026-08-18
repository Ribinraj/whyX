import { AlertTriangle, Inbox, MapPinOff, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type StateType = "empty" | "error" | "unavailable";

const icons = {
  empty: Inbox,
  error: AlertTriangle,
  unavailable: MapPinOff
};

export function StatePanel({ type, title, description, actionLabel, onAction, children }: { type: StateType; title: string; description: string; actionLabel?: string; onAction?: () => void; children?: ReactNode }) {
  const Icon = icons[type];
  return (
    <section className="surface-card mx-auto flex max-w-2xl flex-col items-center px-6 py-12 text-center">
      <span className="mb-5 grid h-16 w-16 place-items-center rounded-full bg-[#EAF0FA] text-brand">
        <Icon aria-hidden="true" className="h-7 w-7" />
      </span>
      <h2 className="display-title text-2xl">{title}</h2>
      <p className="mt-3 max-w-lg text-sm leading-6 text-[#526078]">{description}</p>
      {actionLabel && onAction ? (
        <Button variant="secondary" className="mt-6" onClick={onAction}>
          {type === "error" ? <RefreshCw aria-hidden="true" className="h-4 w-4" /> : null}
          {actionLabel}
        </Button>
      ) : null}
      {children}
    </section>
  );
}
