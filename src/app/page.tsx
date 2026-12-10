
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import InstallApp from "./InstallApp";

const properties = [
  {
    type: "Bedsitter",
    location: "Kisumu, Milimani",
    price: "KSh 6,500",
    color: "from-emerald-100 to-teal-200",
    icon: "🏠",
  },
  {
    type: "One Bedroom",
    location: "Nairobi, Roysambu",
    price: "KSh 12,000",
    color: "from-orange-100 to-amber-200",
    icon: "🏡",
  },
  {
    type: "Two Bedroom",
    location: "Eldoret, Elgon View",
    price: "KSh 18,000",
    color: "from-sky-100 to-blue-200",
    icon: "🏘️",
  },
];

export default function Home() {
  const router = useRouter();

  const [userName, setUserName] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [authMessage, setAuthMessage] = useState("");

  useEffect(() => {
    let mounted = true;

    async function checkUser() {
      const { data, error } = await supabase.auth.getSession();

      if (mounted) {
        if (!error) {
          const user = data.session?.user;

          setUserName(
            user?.user_metadata?.full_name ||
              user?.user_metadata?.name ||
              user?.email?.split("@")[0] ||
              null
          );
        }

        setCheckingAuth(false);
      }
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        const user = session?.user;

        setUserName(
          user?.user_metadata?.full_name ||
            user?.user_metadata?.name ||
            user?.email?.split("@")[0] ||
            null
        );

        setCheckingAuth(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    setAuthMessage("");

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthMessage("Unable to log out. Please try again.");
      setLoggingOut(false);
      return;
    }

    setUserName(null);
    setLoggingOut(false);
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-white text-gray-900">
      {/* Navigation */}
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 md:px-16">
        <Link href="/" className="text-2xl font-black text-emerald-700">
          VACANT<span className="text-gray-900"> RENTALS</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium md:flex">
          <Link href="/" className="hover:text-emerald-700">
            Home
          </Link>
          <Link href="/rentals" className="hover:text-emerald-700">
            Find a House
          </Link>
          <a href="#about" className="hover:text-emerald-700">
            About Us
          </a>
          <Link href="/feedback" className="hover:text-emerald-700">
            Feedback
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <InstallApp />

          {checkingAuth ? (
            <span className="text-sm text-gray-500">
              Checking account...
            </span>
          ) : userName ? (
            <>
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                <div>
                  <p className="text-xs font-bold text-emerald-800">
                    Logged in
                  </p>
                  <p className="max-w-40 truncate text-sm font-semibold text-gray-800">
                    Welcome, {userName}
                  </p>
                </div>
              </div>

              <Link
                href="/dashboard"
                className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                Dashboard
              </Link>

              <Link
                href="/profile"
                className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                Edit Profile
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-60"
              >
                {loggingOut ? "Logging out..." : "Log out"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 font-semibold hover:text-emerald-700"
              >
                Login
              </Link>

              <Link
                href="/login"
                className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      {authMessage && (
        <p className="bg-red-50 px-4 py-2 text-center text-sm text-red-700">
          {authMessage}
        </p>
      )}

      {/* Hero */}
      <section
        id="home"
        className="bg-emerald-950 px-6 py-24 text-center text-white md:py-32"
      >
        <p className="mb-5 font-semibold tracking-widest text-emerald-300">
          YOUR NEXT HOME STARTS HERE
        </p>

        <h1 className="mx-auto max-w-4xl text-4xl font-black leading-tight md:text-6xl">
          Find a Place You'll
          <span className="text-emerald-400">
            {" "}Love to Call Home.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-gray-300">
          Discover vacant rental houses across Kenya.
          Search, compare and connect with property owners.
        </p>

        {/* Search */}
        <div className="mx-auto mt-10 grid max-w-4xl gap-3 rounded-2xl bg-white p-4 text-left shadow-2xl md:grid-cols-4">
          <div className="p-2">
            <label className="text-xs font-bold text-gray-500">
              LOCATION
            </label>
            <input
              placeholder="e.g. Nairobi, Kitale"
              className="mt-2 w-full text-sm text-gray-900 outline-none"
            />
          </div>

          <div className="p-2">
            <label className="text-xs font-bold text-gray-500">
              HOUSE TYPE
            </label>
            <select className="mt-2 w-full bg-white text-sm text-gray-900 outline-none">
              <option>Any house</option>
              <option>Bedsitter</option>
              <option>Studio</option>
              <option>One Bedroom</option>
              <option>Two Bedroom</option>
              <option>Three Bedroom</option>
            </select>
          </div>

          <div className="p-2">
            <label className="text-xs font-bold text-gray-500">
              MAXIMUM RENT
            </label>
            <select className="mt-2 w-full bg-white text-sm text-gray-900 outline-none">
              <option>Any budget</option>
              <option>KSh 5,000</option>
              <option>KSh 10,000</option>
              <option>KSh 15,000</option>
              <option>KSh 20,000</option>
              <option>KSh 30,000+</option>
            </select>
          </div>

          <Link
            href="/rentals"
            className="flex items-center justify-center rounded-xl bg-emerald-700 px-5 py-4 text-center font-bold text-white hover:bg-emerald-800"
          >
            Search Houses
          </Link>
        </div>

        <p className="mt-5 text-sm text-gray-400">
          Find your next home anywhere in Kenya.
        </p>

        {/* Mobile app installation */}
        <div className="mt-8 flex justify-center">
          <InstallApp />
        </div>
      </section>

      {/* Property listings */}
      <section id="houses" className="px-6 py-20 md:px-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-bold text-emerald-700">
              EXPLORE RENTALS
            </p>
            <h2 className="mt-2 text-3xl font-black">
              Featured Houses
            </h2>
            <p className="mt-2 text-gray-500">
              Discover homes that match your budget.
            </p>
          </div>

          <Link
            href="/rentals"
            className="font-bold text-emerald-700"
          >
            View all houses →
          </Link>
        </div>

        <div className="grid gap-7 md:grid-cols-3">
          {properties.map((house) => (
            <article
              key={house.type}
              className="overflow-hidden rounded-2xl border border-gray-100 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div
                className={`flex h-52 items-center justify-center bg-gradient-to-br ${house.color}`}
              >
                <span className="text-7xl">{house.icon}</span>
              </div>

              <div className="p-6">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {house.type}
                </span>

                <h3 className="mt-4 text-xl font-bold">
                  {house.location}
                </h3>

                <p className="mt-2 text-lg font-black text-emerald-700">
                  {house.price}
                  <span className="text-sm font-normal text-gray-500">
                    {" "} / month
                  </span>
                </p>

                <Link
                  href="/rentals"
                  className="mt-5 block rounded-lg border border-emerald-700 py-3 text-center font-bold text-emerald-700 hover:bg-emerald-700 hover:text-white"
                >
                  Explore Available Houses
                </Link>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-5 text-xs text-gray-400">
          Sample listings for design purposes only. Browse actual vacancies using Find a House.
        </p>
      </section>

      {/* Landlord section */}
      <section
        id="about"
        className="bg-gray-50 px-6 py-20 text-center"
      >
        <p className="font-bold text-emerald-700">
          ARE YOU A PROPERTY OWNER?
        </p>

        <h2 className="mt-3 text-3xl font-black">
          Have a Vacant House?
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-gray-600">
          List your rental property on VACANT RENTALS and connect
          with people searching for their next home.
        </p>

        <Link
          href="/login?role=landlord"
          className="mt-8 inline-block rounded-xl bg-emerald-700 px-8 py-4 font-bold text-white hover:bg-emerald-800"
        >
          List Your Property
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 px-6 py-10 text-center text-white">
        <h2 className="text-xl font-black text-emerald-400">
          VACANT RENTALS
        </h2>

        <p className="mt-3 text-sm text-gray-400">
          Find Your Next Home, Without the Hassle.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm">
          <Link href="/rentals" className="text-gray-400 hover:text-white">
            Find a House
          </Link>

          <Link href="/feedback" className="text-gray-400 hover:text-white">
            Send Feedback
          </Link>

          <Link href="/login" className="text-gray-400 hover:text-white">
            Login
          </Link>
        </div>

        <p className="mt-6 text-xs text-gray-500">
          © 2026 VACANT RENTALS. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
