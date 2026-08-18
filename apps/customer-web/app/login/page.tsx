import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginPage } from "@/components/auth/login-page";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to WhyX using your mobile number and a secure one-time code.", robots: { index: false, follow: true } };

export default function Page() { return <Suspense fallback={<div className="page-shell py-20 text-center text-sm">Opening secure sign-in…</div>}><LoginPage /></Suspense>; }
