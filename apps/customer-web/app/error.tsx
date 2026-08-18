"use client";

import { useEffect } from "react";
import { StatePanel } from "@/components/ui/state-panel";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("WhyX customer page error", { message: error.message, digest: error.digest }); }, [error]);
  return <div className="page-shell py-16"><StatePanel type="error" title="This page hit a problem" description="Your cart and entered details are still in this browser. Try loading the page again." actionLabel="Try again" onAction={reset} /></div>;
}
