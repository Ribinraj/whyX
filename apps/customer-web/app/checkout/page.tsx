import type { Metadata } from "next";
import { CheckoutPage } from "@/components/checkout/checkout-page";

export const metadata: Metadata = { title: "Checkout", description: "Choose an address, schedule, sign in and review your WhyX home-service booking.", robots: { index: false, follow: false } };

export default function Page() { return <CheckoutPage />; }
