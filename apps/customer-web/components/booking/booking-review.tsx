"use client";

import { CheckCircle2, MessageSquareText, Star } from "lucide-react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createBookingReview, getBookingReview } from "@/lib/api";
import type { BookingReview, CreateBookingReviewInput } from "@/lib/types";

const RATINGS = [1, 2, 3, 4, 5] as const;

export function BookingReviewCard({ bookingId }: { bookingId: string }) {
  const [review, setReview] = useState<BookingReview | null>();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setReview(await getBookingReview(bookingId));
    } catch {
      setLoadError("Your review could not be loaded. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) {
    return (
      <section className="surface-card mt-5 p-5 sm:p-7" aria-label="Loading booking review" aria-busy="true">
        <div className="skeleton h-4 w-28 rounded" />
        <div className="skeleton mt-4 h-8 w-64 max-w-full rounded-lg" />
        <div className="skeleton mt-6 h-24 rounded-2xl" />
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="surface-card mt-5 border-[#F0C9C4] p-5 sm:p-7" role="alert">
        <p className="eyebrow text-[#B42318]">Review unavailable</p>
        <h2 className="display-title mt-2 text-2xl">Your review could not be loaded.</h2>
        <p className="mt-2 text-sm leading-6 text-[#5A677E]">{loadError}</p>
        <Button type="button" variant="outline" className="mt-5" onClick={() => void load()}>Try again</Button>
      </section>
    );
  }

  if (review) return <SavedReview review={review} />;
  return <ReviewForm bookingId={bookingId} onSaved={setReview} />;
}

function ReviewForm({ bookingId, onSaved }: { bookingId: string; onSaved: (review: BookingReview) => void }) {
  const [overallRating, setOverallRating] = useState(0);
  const [professionalismRating, setProfessionalismRating] = useState<number>();
  const [qualityRating, setQualityRating] = useState<number>();
  const [punctualityRating, setPunctualityRating] = useState<number>();
  const [reviewText, setReviewText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!overallRating) {
      setError("Choose an overall rating from 1 to 5 stars.");
      return;
    }
    const input: CreateBookingReviewInput = {
      overallRating,
      professionalismRating,
      qualityRating,
      punctualityRating,
      ...(reviewText.trim() ? { reviewText: reviewText.trim() } : {}),
    };
    setSaving(true);
    try {
      onSaved(await createBookingReview(bookingId, input));
    } catch {
      setError("Your review could not be saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="surface-card mt-5 overflow-hidden" aria-labelledby="booking-review-title">
      <div className="border-b border-[#D8E4F2] bg-[#F1F6FF] p-5 sm:p-7">
        <p className="eyebrow">Completed visit</p>
        <h2 id="booking-review-title" className="display-title mt-2 text-2xl">How did the work hold up?</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#50617B]">Rate the finished service. The overall score is required; the detail scores and note are optional.</p>
      </div>
      <form className="p-5 sm:p-7" onSubmit={(event) => void submit(event)} noValidate>
        <fieldset>
          <legend className="text-sm font-bold">Overall rating <span className="text-[#B42318]">*</span></legend>
          <p className="mt-1 text-xs text-[#69768B]">Choose 1 star for poor or 5 stars for excellent.</p>
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Overall rating choices">
            {RATINGS.map((rating) => (
              <button
                key={rating}
                type="button"
                aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
                aria-pressed={overallRating === rating}
                onClick={() => setOverallRating(rating)}
                className={`grid h-11 w-11 place-items-center rounded-full border transition motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${overallRating >= rating ? "border-signal bg-[#FFF3E7] text-signal" : "border-[#CBD7E6] bg-white text-[#8B98AA] hover:border-signal hover:text-signal"}`}
              >
                <Star aria-hidden="true" className={`h-5 w-5 ${overallRating >= rating ? "fill-current" : ""}`} />
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <DetailRating label="Professionalism" value={professionalismRating} onChange={setProfessionalismRating} />
          <DetailRating label="Work quality" value={qualityRating} onChange={setQualityRating} />
          <DetailRating label="Punctuality" value={punctualityRating} onChange={setPunctualityRating} />
        </div>

        <label htmlFor="booking-review-text" className="mt-6 block text-sm font-bold">Review note <span className="font-normal text-[#69768B]">(optional)</span></label>
        <textarea
          id="booking-review-text"
          rows={5}
          maxLength={2000}
          value={reviewText}
          onChange={(event) => setReviewText(event.target.value)}
          aria-describedby="booking-review-count"
          className="input-shell mt-2 min-h-32 resize-y py-3"
          placeholder="What went well, or what should WhyX improve?"
        />
        <p id="booking-review-count" className="mt-1 text-right text-xs text-[#758197]">{reviewText.length} / 2000</p>

        {error ? <p className="mt-4 rounded-2xl border border-[#F0C9C4] bg-[#FFF4F2] p-3 text-sm text-[#9C2118]" role="alert">{error}</p> : null}
        <div className="mt-5 flex justify-end">
          <Button type="submit" variant="secondary" loading={saving}>Save review</Button>
        </div>
      </form>
    </section>
  );
}

function DetailRating({ label, value, onChange }: { label: string; value?: number; onChange: (value?: number) => void }) {
  return (
    <label className="text-sm font-bold">
      {label} <span className="font-normal text-[#69768B]">(optional)</span>
      <select
        className="input-shell mt-2 bg-white"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) : undefined)}
      >
        <option value="">Not rated</option>
        {RATINGS.map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
      </select>
    </label>
  );
}

function SavedReview({ review }: { review: BookingReview }) {
  const details = [
    ["Professionalism", review.professionalismRating],
    ["Work quality", review.qualityRating],
    ["Punctuality", review.punctualityRating],
  ].filter((entry): entry is [string, number] => typeof entry[1] === "number");
  return (
    <section className="surface-card mt-5 overflow-hidden" aria-labelledby="saved-review-title" role="status">
      <div className="flex gap-4 bg-[#EFFAF4] p-5 sm:p-7">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-success text-white"><CheckCircle2 aria-hidden="true" className="h-6 w-6" /></span>
        <div>
          <p className="eyebrow text-success">Review received</p>
          <h2 id="saved-review-title" className="display-title mt-1 text-2xl">Thank you for closing the loop.</h2>
          <p className="mt-2 text-sm leading-6 text-[#506B59]">Your feedback is attached to this completed booking.</p>
        </div>
      </div>
      <div className="p-5 sm:p-7">
        <div className="flex items-center gap-3"><RatingDisplay rating={review.overallRating} /><strong className="text-sm">{review.overallRating} / 5 overall</strong></div>
        {details.length ? <dl className="mt-5 grid gap-3 sm:grid-cols-3">{details.map(([label, rating]) => <div key={label} className="rounded-2xl bg-canvas p-3"><dt className="text-xs text-[#69768B]">{label}</dt><dd className="mt-1 text-sm font-bold">{rating} / 5</dd></div>)}</dl> : null}
        {review.reviewText ? <blockquote className="mt-5 flex gap-3 rounded-2xl border border-[#D7E1EE] p-4 text-sm leading-6 text-[#4E5D74]"><MessageSquareText aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-brand" />{review.reviewText}</blockquote> : null}
      </div>
    </section>
  );
}

function RatingDisplay({ rating }: { rating: number }) {
  return <span className="flex gap-1" aria-label={`${rating} out of 5 stars`}>{RATINGS.map((star) => <Star key={star} aria-hidden="true" className={`h-4 w-4 ${star <= rating ? "fill-signal text-signal" : "text-[#C8D1DE]"}`} />)}</span>;
}
