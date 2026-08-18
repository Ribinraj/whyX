import type { Metadata } from "next";
import { BookingsPage } from "@/components/booking/bookings-page";

export const metadata: Metadata = { title: "Your bookings", description: "Track active WhyX service visits and review your completed booking history.", robots: { index: false, follow: false } };

export default function Page() { return <BookingsPage />; }
