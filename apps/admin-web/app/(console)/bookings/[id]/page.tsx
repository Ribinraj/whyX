import type { Metadata } from "next";
import { BookingDetailPage } from "@/components/operations-detail/booking-detail-page";

export const metadata: Metadata = { title: "Booking operations" };

export default async function BookingOperationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookingDetailPage bookingId={id} />;
}
