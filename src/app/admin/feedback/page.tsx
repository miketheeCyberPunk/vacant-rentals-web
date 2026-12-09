
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Feedback = {
  id: string;
  category: string;
  rating: number | null;
  message: string;
  status: string;
  created_at: string;
  user_id: string;
};

type Review = {
  id: string;
  property_id: string;
  display_name: string;
  rating: number;
  review_text: string;
  status: string;
  created_at: string;
  user_id: string;
};

export default function AdminFeedbackPage() {
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError("");

    const [
      { data: feedbackData, error: feedbackError },
      { data: reviewData, error: reviewError }
    ] = await Promise.all([
      supabase
        .from("website_feedback")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("rental_reviews")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (feedbackError || reviewError) {
      console.error(feedbackError || reviewError);
      setError("Unable to load submissions.");
    } else {
      setFeedback((feedbackData || []) as Feedback[]);
      setReviews((reviewData || []) as Review[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    async function checkAdmin() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        router.replace("/login?redirect=/admin/feedback");
        return;
      }

      const { data: isAdmin, error: adminError } = await supabase.rpc(
        "is_vacant_rentals_admin"
      );

      if (adminError || isAdmin !== true) {
        setChecking(false);
        setAuthorized(false);
        return;
      }

      setAuthorized(true);
      setChecking(false);
      loadSubmissions();
    }

    checkAdmin();
  }, [router, loadSubmissions]);

  async function updateFeedbackStatus(id: string, status: string) {
    setMessage("");
    setError("");

    const { error: updateError } = await supabase
      .from("website_feedback")
      .update({ status })
      .eq("id", id);

    if (updateError) {
      console.error(updateError);
      setError("Unable to update feedback status.");
      return;
    }

    setMessage("Feedback status updated.");
    loadSubmissions();
  }

  async function updateReviewStatus(id: string, status: string) {
    setMessage("");
    setError("");

    const { error: updateError } = await supabase
      .from("rental_reviews")
      .update({ status })
      .eq("id", id);

    if (updateError) {
      console.error(updateError);
      setError("Unable to update review status.");
      return;
    }

    setMessage(
      status === "approved"
        ? "Review approved and published."
        : "Review status updated."
    );

    loadSubmissions();
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        Checking administrator access...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-black text-red-700">
          Access Denied
        </h1>
        <p className="mt-3 text-gray-600">
          You do not have administrator permission.
        </p>
        <Link href="/" className="mt-5 font-semibold text-blue-700">
          Return Home
        </Link>
      </main>
    );
  }

  const pendingReviews = reviews.filter(
    (review) => review.status === "pending"
  ).length;

  const newFeedback = feedback.filter(
    (item) => item.status === "new"
  ).length;

  return (
    <main className="min-h-screen bg-gray-100">
      <nav className="bg-gray-900 px-4 py-5 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="text-xl font-black">
            VACANT RENTALS
          </Link>
          <span className="text-sm font-semibold text-gray-300">
            Admin Dashboard
          </span>
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-gray-900">
              Feedback & Reviews
            </h1>
            <p className="mt-2 text-gray-500">
              Manage customer feedback and property reviews.
            </p>
          </div>

          <button
            onClick={loadSubmissions}
            className="rounded-lg bg-blue-700 px-5 py-3 font-bold text-white"
          >
            Refresh
          </button>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Feedback</p>
            <p className="mt-2 text-3xl font-black">{feedback.length}</p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">New Feedback</p>
            <p className="mt-2 text-3xl font-black text-blue-700">
              {newFeedback}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Pending Reviews</p>
            <p className="mt-2 text-3xl font-black text-amber-600">
              {pendingReviews}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-6 rounded-lg bg-green-50 p-4 text-green-800">
            {message}
          </div>
        )}

        {loading && (
          <p className="mt-6 text-gray-500">Loading submissions...</p>
        )}

        <div className="mt-10">
          <h2 className="text-2xl font-black text-gray-900">
            Property Reviews
          </h2>

          {reviews.length === 0 ? (
            <p className="mt-4 rounded-xl bg-white p-6 text-gray-500">
              No property reviews have been submitted yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-xl bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-gray-900">
                        {review.display_name}
                      </p>
                      <p className="mt-1 text-sm text-yellow-500">
                        {"★".repeat(review.rating)}
                        <span className="text-gray-300">
                          {"★".repeat(5 - review.rating)}
                        </span>
                      </p>
                    </div>

                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                      {review.status.toUpperCase()}
                    </span>
                  </div>

                  <p className="mt-4 text-gray-700">
                    {review.review_text}
                  </p>

                  <p className="mt-3 break-all text-xs text-gray-400">
                    Property ID: {review.property_id}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {new Date(review.created_at).toLocaleString()}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        updateReviewStatus(review.id, "approved")
                      }
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white"
                    >
                      Approve
                    </button>

                    <button
                      onClick={() =>
                        updateReviewStatus(review.id, "rejected")
                      }
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white"
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="mt-12">
          <h2 className="text-2xl font-black text-gray-900">
            Website Feedback
          </h2>

          {feedback.length === 0 ? (
            <p className="mt-4 rounded-xl bg-white p-6 text-gray-500">
              No feedback has been submitted yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {feedback.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold capitalize text-gray-900">
                        {item.category} feedback
                      </p>
                      <p className="mt-1 text-yellow-500">
                        {item.rating
                          ? "★".repeat(item.rating)
                          : "No rating"}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                      {item.status.toUpperCase()}
                    </span>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-gray-700">
                    {item.message}
                  </p>

                  <p className="mt-3 text-xs text-gray-400">
                    {new Date(item.created_at).toLocaleString()}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        updateFeedbackStatus(item.id, "in_review")
                      }
                      className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white"
                    >
                      In Review
                    </button>

                    <button
                      onClick={() =>
                        updateFeedbackStatus(item.id, "resolved")
                      }
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white"
                    >
                      Resolve
                    </button>

                    <button
                      onClick={() =>
                        updateFeedbackStatus(item.id, "rejected")
                      }
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white"
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
