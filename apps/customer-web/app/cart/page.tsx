import type { Metadata } from "next";
import { CartPage } from "@/components/cart/cart-page";

export const metadata: Metadata = { title: "Your cart", description: "Review your selected WhyX home services before choosing an address and schedule.", robots: { index: false, follow: true } };

export default function Page() { return <CartPage />; }
