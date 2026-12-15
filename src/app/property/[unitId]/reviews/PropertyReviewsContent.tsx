
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Review = {
  id: string;
  rating: number;
  review_text: string;
  display_name: string;
  created_at: string;
  status: string;
};

type RentalDetails = {
  unit_id: string;
  property_id: string;
  property_name: string;
};

export default function PropertyReviewsPage() {
  const params = useParams();
  const router = useRouter();
  const unitId = params.unitId as string;

  const [userId, setUserId] = useState("");
  const [rental, setRental] = useState<RentalDetails | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPage() {
      try {
        setLoading(true);
        setError("");

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
          router.replace(
            `/login?redirect=${encodeURIComponent(
              `/property/${unitId}/reviews`
            )}`
          );
          return;
        }

        if (!active) return;

        setUserId(authData.user.id);

        const metadata = authData.user.user_metadata || {};

        setDisplayName(
          metadata.full_name ||
            metadata.name ||
            authData.user.email?.split("@")[0] ||
            "Registered User"
        );

        const { data: rentalData, error: rentalError } =
          await supabase.rpc("get_rental_details", {
            p_unit_id: unitId,
          });

        if (rentalError) throw rentalError;

        const property = Array.isArray(rentalData)
          ? rentalData[0]
          : rentalData;

        if (!property) {
          throw new Error("Unable to find this property.");
        }

        if (!active) return;

        setRental(property as RentalDetails);

        const { data: reviewData, error: reviewError } =
          await supabase
            .from("rental_reviews")
            .select(
              "id,rating,review_text,display_name,created_at,status"
            )
            .eq("property_id", property.property_id)
            .eq("status", "approved")
            .order("created_at", { ascending: false });

        if (reviewError) throw reviewError;

        if (!active) return;

        setReviews((reviewData || []) as Review[]);

        const { data: ownReview, error: ownReviewError } =
          await supabase
            .from("rental_reviews")
            .select(
              "id,rating,review_text,display_name,created_at,status"
            )
            .eq("property_id", property.property_id)
            .eq("user_id", authData.user.id)
            .maybeSingle();

        if (ownReviewError) throw ownReviewError;

        if (!active) return;

        setMyReview(ownReview as Review | null);
      } catch (err) {
        console.error("REVIEWS PAGE ERROR:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load property reviews."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (unitId) loadPage();

    return () => {
      active = false;
    };
  }, [unitId, router]);

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  async function submitReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setNotice("");

    if (!rental || reviewText.trim().length < 5) {
      setError("Please write a review of at least 5 characters.");
      return;
    }

    if (!displayName.trim()) {
      setError("Please enter a display name.");
      return;
    }

    setSubmitting(true);

    try {
      const { data, error: submitError } = await supabase
        .from("rental_reviews")
        .insert({
          property_id: rental.property_id,
          unit_id: unitId,
          user_id: userId,
          display_name: displayName.trim(),
          rating,
          review_text: reviewText.trim(),
          status: "pending",
        })
        .select(
          "id,rating,review_text,display_name,created_at,status"
        )
        .single();

      if (submitError) {
        if (submitError.code === "23505") {
          throw new Error(
            "You have already submitted a review for this property."
          );
        }

        throw submitError;
      }

      setMyReview(data as Review);
      setReviewText("");
      setRating(5);
      setNotice(
        "Your review has been submitted successfully. It will appear publicly after approval."
      );
    } catch (err) {
      console.error("REVIEW SUBMISSION ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Your review could not be submitted. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F6F8F5] px-4">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700" />
          <p className="mt-5 text-sm font-semibold text-slate-600">
            Loading property reviews...
          </p>
        </div>
      </main>
    );
  }

  if (!rental) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F6F8F5] px-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="text-5xl">⌂</div>
          <h1 className="mt-4 text-2xl font-black text-slate-950">
            Property unavailable
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error || "We could not find this property."}
          </p>
          <Link
            href="/rentals"
            className="mt-6 inline-flex rounded-xl bg-emerald-800 px-6 py-3 font-bold text-white hover:bg-emerald-900"
          >
            Browse rentals
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F6F8F5] text-slate-900">
      <nav className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102D23] text-xl font-black text-white">
              V
            </span>
            <span className="text-lg font-black tracking-tight text-slate-950">
              VACANT<span className="text-emerald-700"> RENTALS</span>
            </span>
          </Link>

          <Link
            href={`/property/${unitId}`}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
          >
            ← Back to Property
          </Link>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700">
            Community feedback
          </p>

          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Ratings & Reviews
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            Real experiences help people make better rental decisions.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-500">
            <Link href="/" className="hover:text-emerald-700">
              Home
            </Link>
            <span>/</span>
            <Link href="/rentals" className="hover:text-emerald-700">
              Find a House
            </Link>
            <span>/</span>
            <Link
              href={`/property/${unitId}`}
              className="max-w-[220px] truncate hover:text-emerald-700"
            >
              {rental.property_name}
            </Link>
            <span>/</span>
            <span className="text-slate-800">Reviews</span>
          </div>
        </div>

        <section className="grid items-stretch gap-6 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102D23] via-[#075C46] to-[#087F5B] p-7 text-white shadow-lg lg:col-span-2 sm:p-9">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -right-5 -top-5 h-40 w-40 rounded-full border border-white/10" />

            <div className="relative">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-100">
                Property feedback
              </p>

              <h2 className="mt-3 text-2xl font-black sm:text-3xl">
                {rental.property_name}
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-6 text-emerald-100">
                Discover what other people think about this property and
                share your own experience.
              </p>

              <div className="mt-8 flex flex-wrap items-end gap-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-5xl font-black">
                      {reviews.length > 0
                        ? averageRating.toFixed(1)
                        : "—"}
                    </span>
                    <span className="text-3xl text-amber-300">★</span>
                  </div>

                  <p className="mt-2 text-xs font-semibold text-emerald-100">
                    Average rating
                  </p>
                </div>

                <div className="mb-1 h-12 w-px bg-white/20" />

                <div>
                  <p className="text-2xl font-black">
                    {reviews.length}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-emerald-100">
                    Approved reviews
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
              Rating breakdown
            </h3>

            <div className="mt-6 space-y-4">
              {ratingCounts.map((item) => {
                const percentage =
                  reviews.length > 0
                    ? (item.count / reviews.length) * 100
                    : 0;

                return (
                  <div
                    key={item.star}
                    className="flex items-center gap-3"
                  >
                    <span className="w-8 text-xs font-bold text-slate-600">
                      {item.star} ★
                    </span>

                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <span className="w-6 text-right text-xs font-semibold text-slate-500">
                      {item.count}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
              Only approved reviews are included in the public rating.
            </p>
          </div>
        </section>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold leading-6 text-emerald-900">
            ✓ {notice}
          </div>
        )}

        <div className="mt-8 grid items-start gap-7 lg:grid-cols-5">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 sm:p-7">
            <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
              Your experience matters
            </p>

            <h2 className="mt-2 text-2xl font-black text-slate-950">
              Share your experience
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              Help other house hunters understand what to expect from
              this property.
            </p>

            {myReview ? (
              <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-black text-slate-900">
                    Your submitted review
                  </p>
                  <span className="text-amber-500">
                    {"★".repeat(myReview.rating)}
                    <span className="text-slate-300">
                      {"★".repeat(5 - myReview.rating)}
                    </span>
                  </span>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-700">
                  {myReview.review_text}
                </p>

                <div className="mt-4 rounded-xl bg-white p-3">
                  <p className="text-xs font-bold text-slate-500">
                    REVIEW STATUS
                  </p>
                  <p className="mt-1 text-sm font-black text-emerald-800">
                    {myReview.status === "approved"
                      ? "Approved"
                      : myReview.status === "rejected"
                        ? "Not approved"
                        : "Awaiting approval"}
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={submitReview} className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="displayName"
                    className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-700"
                  >
                    Display name
                  </label>

                  <input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    maxLength={80}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-700">
                    Your rating
                  </label>

                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} out of 5`}
                        aria-pressed={rating === star}
                        className={`rounded-lg p-1 text-3xl transition hover:scale-110 ${
                          star <= rating
                            ? "text-amber-400"
                            : "text-slate-200 hover:text-amber-300"
                        }`}
                      >
                        ★
                      </button>
                    ))}

                    <span className="ml-2 text-xs font-bold text-slate-500">
                      {rating}/5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reviewText"
                    className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-700"
                  >
                    Your review
                  </label>

                  <textarea
                    id="reviewText"
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    required
                    minLength={5}
                    maxLength={2000}
                    rows={6}
                    placeholder="What was your experience with this property?"
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-6 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                  />

                  <p className="mt-2 text-right text-xs text-slate-400">
                    {reviewText.length}/2000 characters
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-800 px-6 py-4 text-sm font-black text-white shadow-md shadow-emerald-800/10 transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Submitting your review..."
                    : "Submit Property Review"}
                </button>

                <p className="text-center text-xs leading-5 text-slate-500">
                  Reviews are checked by VACANT RENTALS before they
                  appear publicly.
                </p>
              </form>
            )}
          </section>

          <section className="lg:col-span-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                  Community voices
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-950">
                  What people are saying
                </h2>
              </div>

              <span className="rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-600 shadow-sm">
                {reviews.length} approved
              </span>
            </div>

            {reviews.length === 0 ? (
              <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white p-9 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-3xl">
                  ⭐
                </div>

                <h3 className="mt-5 text-lg font-black text-slate-950">
                  Be the first to share
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  This property does not have any approved reviews yet.
                  Your experience could help someone find their next home.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-100 hover:shadow-md sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-lg font-black text-emerald-800">
                          {(review.display_name || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <p className="font-black text-slate-950">
                            {review.display_name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {new Date(
                              review.created_at
                            ).toLocaleDateString("en-KE", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-600">
                        {"★".repeat(review.rating)}
                        <span className="text-slate-300">
                          {"★".repeat(5 - review.rating)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">
                      {review.review_text}
                    </p>

                    <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs font-semibold text-emerald-700">
                      <span>✓</span>
                      Approved community review
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="mt-10 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5 sm:flex sm:items-center sm:justify-between sm:gap-5">
          <div>
            <h3 className="font-black text-slate-900">
              Want to know more about this home?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Return to the property page to view details and contact
              the landlord.
            </p>
          </div>

          <Link
            href={`/property/${unitId}`}
            className="mt-4 inline-flex shrink-0 items-center justify-center rounded-xl bg-[#102D23] px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-900 sm:mt-0"
          >
            View Property →
          </Link>
        </div>
      </div>

      <footer className="mt-10 bg-[#102D23] px-6 py-9 text-center text-white">
        <Link href="/" className="text-lg font-black">
          VACANT<span className="text-lime-300"> RENTALS</span>
        </Link>
        <p className="mt-2 text-sm text-emerald-100/70">
          Find Your Next Home, Without the Hassle.
        </p>
        <p className="mt-5 text-xs text-emerald-100/50">
          © 2026 VACANT RENTALS. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
