
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function FeedbackPage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [category, setCategory] = useState("website");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login?redirect=/feedback");
        return;
      }

      setUserId(data.user.id);
      setLoading(false);
    }

    checkUser();
  }, [router]);

  async function submitFeedback(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (message.trim().length < 5) {
      setError("Please enter at least 5 characters.");
      return;
    }

    setSubmitting(true);

    const { error: submitError } = await supabase
      .from("website_feedback")
      .insert({
        user_id: userId,
        category,
        rating,
        message: message.trim(),
        status: "new",
      });

    setSubmitting(false);

    if (submitError) {
      console.error(submitError);
      setError("Your feedback could not be submitted. Please try again.");
      return;
    }

    setMessage("");
    setRating(5);
    setCategory("website");
    setNotice("Thank you! Your feedback has been submitted successfully.");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 text-lg font-semibold text-slate-900">
        Loading feedback page...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <nav className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
          <Link href="/" className="text-xl font-black text-blue-800">
            VACANT RENTALS
          </Link>

          <Link
            href="/rentals"
            className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-200"
          >
            Browse Houses
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-9">
          <div className="text-center">
            <div className="text-5xl">💬</div>

            <h1 className="mt-4 text-3xl font-black text-slate-950">
              Your Feedback Matters
            </h1>

            <p className="mt-3 text-base leading-relaxed text-slate-700">
              Help us make VACANT RENTALS more useful, reliable and
              trustworthy. Your suggestions help us improve.
            </p>
          </div>

          {notice && (
            <div className="mt-6 rounded-lg border border-green-300 bg-green-100 p-4 font-semibold text-green-900">
              {notice}
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-lg border border-red-300 bg-red-100 p-4 font-semibold text-red-900">
              {error}
            </div>
          )}

          <form onSubmit={submitFeedback} className="mt-9 space-y-7">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-900">
                Feedback Category
              </label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border-2 border-slate-300 bg-white p-3.5 text-base font-medium text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              >
                <option value="website">Website experience</option>
                <option value="landlord">Landlord experience</option>
                <option value="property">Property listing</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-3 block text-sm font-bold text-slate-900">
                Rate your experience
              </label>

              <div className="flex items-center gap-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                    aria-pressed={star <= rating}
                    className={`text-4xl transition-transform hover:scale-110 ${
                      star <= rating
                        ? "text-amber-400"
                        : "text-slate-300 hover:text-amber-300"
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <p className="mt-2 text-sm font-semibold text-slate-700">
                {rating} out of 5 stars
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-900">
                Your Feedback
              </label>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                minLength={5}
                maxLength={2000}
                rows={6}
                placeholder="Tell us what is working well or what we should improve..."
                className="w-full rounded-lg border-2 border-slate-300 bg-white p-4 text-base text-slate-950 placeholder:text-slate-500 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-right text-xs font-medium text-slate-600">
                {message.length}/2000 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-green-700 px-6 py-4 text-base font-extrabold text-white shadow-md transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-200 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {submitting ? "Submitting..." : "Submit Feedback"}
            </button>
          </form>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm font-medium text-slate-700">
        © {new Date().getFullYear()} VACANT RENTALS. All rights reserved.
      </footer>
    </main>
  );
}
