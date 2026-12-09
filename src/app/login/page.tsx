
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [isRegistering, setIsRegistering] = useState(false);
  const [role, setRole] = useState("tenant");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (isRegistering && password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { role } },
        });

        if (error) throw error;

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setMessage("Account created! Check your email to confirm your account.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.push("/");
        router.refresh();
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full rounded-lg border border-slate-400 bg-white px-4 py-3 text-slate-950 placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700";

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">

        <a href="/" className="text-2xl font-extrabold text-emerald-800">
          VACANT RENTALS
        </a>

        <p className="mt-2 text-sm font-medium text-slate-600">
          Find a place you can call home.
        </p>

        <h1 className="mt-8 text-3xl font-bold text-slate-950">
          {isRegistering ? "Create your account" : "Welcome back"}
        </h1>

        <p className="mb-7 mt-2 text-slate-700">
          {isRegistering
            ? "Join VACANT RENTALS and get started."
            : "Log in to continue to your account."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">

          {isRegistering && (
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-900">
                I want to:
              </label>

              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={inputStyle}
              >
                <option value="tenant">Find a house (Tenant)</option>
                <option value="landlord">List my houses (Landlord)</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-900">
              Email address
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputStyle}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-900">
              Password
            </label>

            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={inputStyle}
            />
          </div>

          {isRegistering && (
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-900">
                Confirm password
              </label>

              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                className={inputStyle}
              />
            </div>
          )}

          {message && (
            <div
              role="status"
              className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-emerald-950"
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-800 px-4 py-3 font-bold text-white transition hover:bg-emerald-950 focus:outline-none focus:ring-4 focus:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : isRegistering
                ? "Create account"
                : "Log in"}
          </button>

        </form>

        <div className="mt-7 border-t border-slate-200 pt-6 text-center">

          <p className="text-sm text-slate-700">
            {isRegistering
              ? "Already have an account?"
              : "Don't have an account?"}
          </p>

          <button
            type="button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setMessage("");
            }}
            className="mt-2 font-bold text-emerald-800 underline underline-offset-4 hover:text-emerald-950"
          >
            {isRegistering ? "Log in here" : "Create an account"}
          </button>

        </div>

      </div>
    </main>
  );
}
