
"use client";

import { useEffect, useState } from "react";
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
    async function loadPage() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        router.replace(
          `/login?redirect=/property/${unitId}/reviews`
        );
        return;
      }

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
          p_unit_id: unitId
        });

      if (rentalError || !rentalData || rentalData.length === 0) {
        setError("Unable to load this property.");
        setLoading(false);
        return;
      }

      const property = rentalData[0] as RentalDetails;
      setRental(property);

      const { data: reviewData, error: reviewError } = await supabase
        .from("rental_reviews")
        .select("id,rating,review_text,display_name,created_at,status")
        .eq("property_id", property.property_id)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (reviewError) {
        console.error(reviewError);
        setError("Unable to load property reviews.");
        setLoading(false);
        return;
      }

      setReviews((reviewData || []) as Review[]);

      const { data: ownReview } = await supabase
        .from("rental_reviews")
        .select("id,rating,review_text,display_name,created_at,status")
        .eq("property_id", property.property_id)
        .eq("user_id", authData.user.id)
        .maybeSingle();

      setMyReview(ownReview as Review | null);
      setLoading(false);
    }

    loadPage();
  }, [unitId, router]);

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  async function submitReview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!rental || reviewText.trim().length < 5) {
      setError("Please write a review of at least 5 characters.");
      return;
    }

    setSubmitting(true);

    const { data, error: submitError } = await supabase
      .from("rental_reviews")
      .insert({
        property_id: rental.property_id,
        unit_id: unitId,
        user_id: userId,
        display_name: displayName.trim(),
        rating,
        review_text: reviewText.trim(),
        status: "pending"
      })
      .select("id,rating,review_text,display_name,created_at,status")
      .single();

    setSubmitting(false);

    if (submitError) {
      console.error(submitError);

      if (submitError.code === "23505") {
        setError("You have already submitted a review for this property.");
      } else {
        setError("Your review could not be submitted. Please try again.");
      }
      return;
    }

    setMyReview(data as Review);
    setReviewText("");
    setNotice("Your review has been submitted and is awaiting approval.");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        Loading property reviews...
      </main>
    );
  }

  if (!rental) {
    return (
      <main className="p-10 text-center">
        <p>{error || "Property not found."}</p>
        <Link href="/rentals" className="mt-4 inline-block text-blue-700">
          Browse rentals
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <nav className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
          <Link href="/" className="text-xl font-black text-blue-700">
            VACANT RENTALS
          </Link>
          <Link href={`/property/${unitId}`} className="text-sm font-semibold">
            Back to Property
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-black text-gray-900">
            Ratings & Reviews
          </h1>

          <h2 className="mt-2 text-lg font-semibold text-gray-700">
            {rental.property_name}
          </h2>

          <div className="mt-5 rounded-xl bg-blue-50 p-5">
            <p className="text-4xl font-black text-gray-900">
              {reviews.length > 0 ? averageRating.toFixed(1) : "—"}
              <span className="ml-2 text-yellow-400">★</span>
            </p>
            <p className="mt-1 text-sm text-gray-600">
              {reviews.length} approved review{reviews.length === 1 ? "" : "s"}
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="mt-5 rounded-lg bg-green-50 p-4 text-green-800">
              {notice}
            </div>
          )}

          <div className="mt-8">
            <h3 className="text-xl font-bold text-gray-900">
              Share your experience
            </h3>

            {myReview ? (
              <div className="mt-4 rounded-xl border p-5">
                <p className="font-bold text-gray-800">
                  Your review:{" "}
                  <span className="text-yellow-500">
                    {"★".repeat(myReview.rating)}
                  </span>
                </p>
                <p className="mt-2 text-gray-600">{myReview.review_text}</p>
                <p className="mt-3 text-sm font-semibold text-amber-700">
                  Status: {myReview.status === "approved"
                    ? "Approved"
                    : myReview.status === "rejected"
                    ? "Not approved"
                    : "Awaiting approval"}
                </p>
              </div>
            ) : (
              <form onSubmit={submitReview} className="mt-4 space-y-5">
                <div>
                  <label className="mb-2 block font-semibold text-gray-700">
                    Your display name
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    maxLength={80}
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-gray-700">
                    Your rating
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} out of 5`}
                        className={`text-3xl ${
                          star <= rating ? "text-yellow-400" : "text-gray-300"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-gray-700">
                    Your review
                  </label>
                  <textarea
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    required
                    minLength={5}
                    maxLength={2000}
                    rows={5}
                    placeholder="Share your experience with this property..."
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-blue-700 px-6 py-4 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Property Review"}
                </button>

                <p className="text-xs text-gray-500">
                  Reviews are checked by VACANT RENTALS before being
                  published.
                </p>
              </form>
            )}
          </div>

          <div className="mt-10 border-t pt-7">
            <h3 className="text-xl font-bold text-gray-900">
              Customer Reviews
            </h3>

            {reviews.length === 0 ? (
              <p className="mt-4 text-gray-500">
                No approved reviews yet. Be the first to share your experience.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {reviews.map((review) => (
                  <article key={review.id} className="rounded-xl border p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-gray-900">
                        {review.display_name}
                      </p>
                      <span className="text-yellow-500">
                        {"★".repeat(review.rating)}
                        <span className="text-gray-300">
                          {"★".repeat(5 - review.rating)}
                        </span>
                      </span>
                    </div>

                    <p className="mt-3 text-gray-700">
                      {review.review_text}
                    </p>

                    <p className="mt-3 text-xs text-gray-400">
                      {new Date(review.created_at).toLocaleDateString()}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
