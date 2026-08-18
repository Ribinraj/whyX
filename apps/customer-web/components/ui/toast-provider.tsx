"use client";

import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type ToastTone = "success" | "error" | "info";
interface Toast { id: number; title: string; description?: string; tone: ToastTone }
interface ToastContextValue { notify: (toast: Omit<Toast, "id">) => void }

const ToastContext = createContext<ToastContextValue | null>(null);
let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const remove = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);
  const notify = useCallback((toast: Omit<Toast, "id">) => {
    const id = ++toastId;
    setToasts((current) => [...current.slice(-2), { ...toast, id }]);
    window.setTimeout(() => remove(id), 4200);
  }, [remove]);
  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed bottom-20 right-4 z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 md:bottom-5">
        {toasts.map((toast) => {
          const Icon = toast.tone === "success" ? CheckCircle2 : toast.tone === "error" ? XCircle : Info;
          return (
            <div key={toast.id} role={toast.tone === "error" ? "alert" : "status"} className="pointer-events-auto flex gap-3 rounded-2xl border border-[#D6DFEC] bg-white p-4 shadow-float">
              <Icon aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${toast.tone === "success" ? "text-success" : toast.tone === "error" ? "text-[#B42318]" : "text-brand"}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink">{toast.title}</p>
                {toast.description ? <p className="mt-1 text-xs leading-5 text-[#5B6880]">{toast.description}</p> : null}
              </div>
              <button type="button" onClick={() => remove(toast.id)} aria-label="Dismiss notification" className="grid h-7 w-7 place-items-center rounded-full text-[#67738A] hover:bg-[#EDF2F9] hover:text-ink">
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used within ToastProvider");
  return value;
}
