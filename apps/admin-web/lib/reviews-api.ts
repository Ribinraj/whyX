import { api } from "@/lib/api";

export type ReviewModerationStatus = "pending" | "approved" | "rejected" | "all";

export interface AdminReviewQueueItem {
  id: string;
  overallRating: number;
  professionalismRating: number | null;
  qualityRating: number | null;
  punctualityRating: number | null;
  reviewText: string | null;
  approved: boolean;
  approvedAt: string | null;
  rejectedAt: string | null;
  moderationNote: string | null;
  createdAt: string;
  moderationStatus: Exclude<ReviewModerationStatus, "all">;
  customer: { id: string; name: string; mobile: string };
  serviceRequest: {
    id: string;
    reference: string;
    status: string;
    scheduledStart: string;
    items: Array<{
      id: string;
      catalogueServiceId: string | null;
      serviceName: string;
      serviceCode: string;
      variantName: string | null;
    }>;
  };
}

export interface AdminReviewQueue {
  items: AdminReviewQueueItem[];
  summary: { pending: number; approved: number; rejected: number };
}

export function getAdminReviews(status: ReviewModerationStatus, token: string, signal?: AbortSignal) {
  return api.request<AdminReviewQueue>(`/admin/reviews?status=${encodeURIComponent(status)}`, {
    token,
    signal,
  });
}

export function approveAdminReview(reviewId: string, note: string, token: string) {
  return api.post<AdminReviewQueue>(
    `/admin/reviews/${encodeURIComponent(reviewId)}/approval`,
    note.trim() ? { note: note.trim() } : {},
    token,
  );
}

export function rejectAdminReview(reviewId: string, note: string, token: string) {
  return api.post<AdminReviewQueue>(
    `/admin/reviews/${encodeURIComponent(reviewId)}/rejection`,
    note.trim() ? { note: note.trim() } : {},
    token,
  );
}
