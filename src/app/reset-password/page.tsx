
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setHasSession(false);
      } else {
        setHasSession(true);
      }

      setCheckingSession(false);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setHasSession(!!session);
      setCheckingSession(false);
    });

    checkSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    if (password.length < 6) {
      setMessage("Your password must contain at least 6 characters.");
      setIsError(true);
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      setIsError(true);
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      setMessage("Your password has been updated successfully.");

      await supabase.auth.signOut();

      setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 2000);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to update your password. Please request a new reset link."
      );
      setIsError(true);
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full rounded-lg border border-slate-400 bg-white px-4 py-3 text-slate-950 placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700";

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <p className="font-semibold text-slate-700">
          Verifying your password reset link...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <a href="/" className="text-2xl font-extrabold text-emerald-800">
          VACANT RENTALS
        </a>

        <h1 className="mt-8 text-3xl font-bold text-slate-950">
          Create a new password
        </h1>

        <p className="mb-7 mt-2 text-slate-700">
          Choose a new password for your VACANT RENTALS account.
        </p>

        {!hasSession ? (
          <div className="space-y-5">
            <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900">
              This password reset link is invalid, expired, or has already
              been used. Please request a new one.
            </div>

            <button
              type="button"
              onClick={() => router.push("/login")}
              className="w-full rounded-lg bg-emerald-800 px-4 py-3 font-bold text-white hover:bg-emerald-950"
            >
              Return to login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-900">
                New password
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your new password"
                className={inputStyle}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-900">
                Confirm new password
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your new password"
                className={inputStyle}
              />
            </div>

            {message && (
              <div
                role="status"
                className={`rounded-lg border p-3 text-sm font-medium ${
                  isError
                    ? "border-red-300 bg-red-50 text-red-900"
                    : "border-emerald-300 bg-emerald-50 text-emerald-950"
                }`}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-800 px-4 py-3 font-bold text-white transition hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Updating password..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
