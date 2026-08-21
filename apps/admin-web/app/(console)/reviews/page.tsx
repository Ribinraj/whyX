import type { Metadata } from "next";
import { ReviewModerationPage } from "@/components/reviews/review-moderation-page";

export const metadata: Metadata = { title: "Review moderation" };

export default function ReviewsPage() {
  return <ReviewModerationPage />;
}
