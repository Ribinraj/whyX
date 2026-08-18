import type { Metadata } from "next";
import { AccountPage } from "@/components/account/account-page";

export const metadata: Metadata = { title: "Your account", description: "Manage your WhyX bookings, addresses, quote requests, payments and invoices.", robots: { index: false, follow: false } };

export default function Page() { return <AccountPage />; }
