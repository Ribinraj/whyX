import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmationPage } from "@/components/booking/confirmation-page";

export const metadata: Metadata = { title: "Booking confirmed", robots: { index: false, follow: false } };

export default function Page() { return <Suspense fallback={<div className="page-shell py-20 text-center text-sm">Opening booking confirmation…</div>}><ConfirmationPage /></Suspense>; }
