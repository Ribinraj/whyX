import type { Metadata } from "next";
import { BookingTracker } from "@/components/booking/booking-tracker";

export const metadata: Metadata = { title: "Track booking", description: "Follow the status of your WhyX home-service booking.", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <BookingTracker id={id} />; }
