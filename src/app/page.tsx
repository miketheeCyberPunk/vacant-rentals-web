
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import InstallApp from "./InstallApp";

const houseTypes = [
  {
    name: "Bedsitters",
    description: "Affordable spaces for independent living.",
    image:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=900&q=85",
    count: "01",
  },
  {
    name: "Studios",
    description: "Smart spaces designed around your lifestyle.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&q=85",
    count: "02",
  },
  {
    name: "One Bedroom",
    description: "More room to make yourself at home.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900&q=85",
    count: "03",
  },
  {
    name: "Family Homes",
    description: "Comfortable spaces with room to grow.",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=900&q=85",
    count: "04",
  },
];

const steps = [
  {
    number: "01",
    title: "Explore properties",
    description:
      "Discover available rental homes in your preferred town and neighbourhood.",
    icon: "⌕",
  },
  {
    number: "02",
    title: "Compare your options",
    description:
      "Check rent, property types, locations and details before deciding.",
    icon: "▤",
  },
  {
    number: "03",
    title: "Find your next home",
    description:
      "Connect with the property contact and arrange your next step.",
    icon: "⌂",
  },
];

export default function Home() {
  const router = useRouter();

  const [userName, setUserName] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [location, setLocation] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [budget, setBudget] = useState("");

  useEffect(() => {
    let mounted = true;

    async function checkUser() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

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

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      const user = session?.user;

      setUserName(
        user?.user_metadata?.full_name ||
          user?.user_metadata?.name ||
          user?.email?.split("@")[0] ||
          null
      );

      setCheckingAuth(false);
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
    setMobileMenuOpen(false);
    router.refresh();
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const params = new URLSearchParams();

    if (location.trim()) {
      params.set("town", location.trim());
    }

    if (propertyType) {
      params.set("property_type", propertyType);
    }

    if (budget) {
      params.set("max_rent", budget);
    }

    const query = params.toString();

    router.push(query ? `/rentals?${query}` : "/rentals");
  }

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">

      {/* NAVIGATION */}

      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

          <Link
            href="/"
            onClick={closeMobileMenu}
            className="flex items-center gap-2.5"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#123B32] text-2xl font-black text-white">
              V
            </span>

            <span className="text-lg font-black tracking-tight text-[#142C26] sm:text-xl">
              VACANT<span className="text-[#15956F]">RENTALS</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 lg:flex">
            <Link
              href="/"
              className="text-sm font-bold text-[#15956F]"
            >
              Home
            </Link>

            <Link
              href="/rentals"
              className="text-sm font-semibold text-slate-600 transition hover:text-[#15956F]"
            >
              Find a house
            </Link>

            <a
              href="#how-it-works"
              className="text-sm font-semibold text-slate-600 transition hover:text-[#15956F]"
            >
              How it works
            </a>

            <Link
              href="/feedback"
              className="text-sm font-semibold text-slate-600 transition hover:text-[#15956F]"
            >
              Feedback
            </Link>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <InstallApp />

            {checkingAuth ? (
              <span className="text-sm text-slate-400">
                Checking account...
              </span>
            ) : userName ? (
              <>
                <div className="max-w-40 rounded-xl bg-emerald-50 px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Signed in
                  </p>
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {userName}
                  </p>
                </div>

                <Link
                  href="/dashboard"
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-emerald-700 hover:text-emerald-800"
                >
                  Dashboard
                </Link>

                <Link
                  href="/profile"
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-emerald-700 hover:text-emerald-800"
                >
                  Profile
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="rounded-xl bg-[#142C26] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:opacity-60"
                >
                  {loggingOut ? "Logging out..." : "Log out"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-2.5 text-sm font-bold text-slate-700 transition hover:text-emerald-700"
                >
                  Log in
                </Link>

                <Link
                  href="/login"
                  className="rounded-xl bg-[#15956F] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:bg-[#107B5C]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-2xl text-slate-800 lg:hidden"
          >
            {mobileMenuOpen ? "×" : "☰"}
          </button>
        </nav>

        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-5 py-5 shadow-xl lg:hidden">
            <div className="flex flex-col gap-1">

              <Link
                href="/"
                onClick={closeMobileMenu}
                className="rounded-xl bg-emerald-50 px-4 py-3 font-bold text-emerald-800"
              >
                Home
              </Link>

              <Link
                href="/rentals"
                onClick={closeMobileMenu}
                className="rounded-xl px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Find a house
              </Link>

              <a
                href="#how-it-works"
                onClick={closeMobileMenu}
                className="rounded-xl px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                How it works
              </a>

              <Link
                href="/feedback"
                onClick={closeMobileMenu}
                className="rounded-xl px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Feedback
              </Link>

              <div className="my-3 border-t border-slate-100" />

              <InstallApp />

              {checkingAuth ? (
                <p className="px-4 py-3 text-sm text-slate-400">
                  Checking account...
                </p>
              ) : userName ? (
                <>
                  <p className="px-4 py-2 text-sm font-semibold text-emerald-800">
                    Welcome, {userName}
                  </p>

                  <Link
                    href="/dashboard"
                    onClick={closeMobileMenu}
                    className="rounded-xl px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Dashboard
                  </Link>

                  <Link
                    href="/profile"
                    onClick={closeMobileMenu}
                    className="rounded-xl px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit profile
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-xl bg-slate-950 px-4 py-3 text-left font-semibold text-white disabled:opacity-60"
                  >
                    {loggingOut ? "Logging out..." : "Log out"}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={closeMobileMenu}
                    className="rounded-xl px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Log in
                  </Link>

                  <Link
                    href="/login"
                    onClick={closeMobileMenu}
                    className="rounded-xl bg-[#15956F] px-4 py-3 text-center font-bold text-white"
                  >
                    Create an account
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {authMessage && (
        <div className="bg-red-50 px-5 py-3 text-center text-sm font-medium text-red-700">
          {authMessage}
        </div>
      )}

      {/* HERO */}

      <section className="relative bg-[#142C26]">

        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=2200&q=90')",
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#102D23]/90 via-[#102D23]/65 to-[#102D23]/20" />

        <div className="relative mx-auto max-w-7xl px-5 pb-36 pt-20 sm:pb-40 sm:pt-28 lg:px-8 lg:pb-44 lg:pt-36">

          <div className="max-w-3xl">

            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-lime-300" />
              <span className="text-xs font-bold uppercase tracking-[0.17em] text-white">
                Find a place to call home
              </span>
            </div>

            <h1 className="max-w-3xl text-4xl font-black leading-[1.12] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Your next home.
              <br />
              Your next chapter.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-white/80 sm:text-lg">
              Discover available rental homes across Kenya.
              Explore your options, compare spaces and find
              somewhere that feels right.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/rentals"
                className="rounded-xl bg-[#B7E36B] px-7 py-4 text-sm font-extrabold text-[#142C26] shadow-xl transition hover:-translate-y-1 hover:bg-lime-200"
              >
                Explore properties <span className="ml-2">→</span>
              </Link>

              <Link
                href="/login?role=landlord"
                className="rounded-xl border border-white/50 bg-white/10 px-7 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                List your property
              </Link>
            </div>
          </div>
        </div>

        {/* FLOATING PROPERTY SEARCH */}

        <div className="relative z-10 mx-auto -mt-24 max-w-7xl px-5 pb-12 lg:px-8">

          <div className="rounded-2xl bg-white p-5 shadow-2xl shadow-black/15 sm:p-7">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.17em] text-[#15956F]">
                  Start your search
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-[#142C26] sm:text-2xl">
                  Find a home that fits your life.
                </h2>
              </div>

              <span className="hidden rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 sm:inline-flex">
                Rental homes in Kenya
              </span>
            </div>

            <form
              onSubmit={handleSearch}
              className="grid gap-3 md:grid-cols-2 lg:grid-cols-4"
            >

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition focus-within:border-[#15956F] focus-within:bg-white">
                <label
                  htmlFor="home-location"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500"
                >
                  Location
                </label>

                <input
                  id="home-location"
                  type="text"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Town or neighbourhood"
                  className="mt-2 w-full border-0 bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400 focus:ring-0"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition focus-within:border-[#15956F] focus-within:bg-white">
                <label
                  htmlFor="home-type"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500"
                >
                  Property type
                </label>

                <select
                  id="home-type"
                  value={propertyType}
                  onChange={(event) => setPropertyType(event.target.value)}
                  className="mt-2 w-full border-0 bg-transparent text-sm font-semibold text-slate-800 outline-none focus:ring-0"
                >
                  <option value="">Any property type</option>
                  <option value="Bedsitter">Bedsitter</option>
                  <option value="Studio">Studio</option>
                  <option value="One Bedroom">One Bedroom</option>
                  <option value="Two Bedroom">Two Bedroom</option>
                  <option value="Three Bedroom">Three Bedroom</option>
                  <option value="Family Home">Family Home</option>
                </select>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition focus-within:border-[#15956F] focus-within:bg-white">
                <label
                  htmlFor="home-budget"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500"
                >
                  Maximum monthly rent
                </label>

                <select
                  id="home-budget"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  className="mt-2 w-full border-0 bg-transparent text-sm font-semibold text-slate-800 outline-none focus:ring-0"
                >
                  <option value="">Any budget</option>
                  <option value="5000">Up to KSh 5,000</option>
                  <option value="10000">Up to KSh 10,000</option>
                  <option value="15000">Up to KSh 15,000</option>
                  <option value="20000">Up to KSh 20,000</option>
                  <option value="30000">Up to KSh 30,000</option>
                  <option value="50000">Up to KSh 50,000</option>
                  <option value="100000">Up to KSh 100,000</option>
                </select>
              </div>

              <button
                type="submit"
                className="flex min-h-14 items-center justify-center gap-3 rounded-xl bg-[#15956F] px-6 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:bg-[#107B5C]"
              >
                <span className="text-lg">⌕</span>
                Search homes
              </button>

            </form>
          </div>
        </div>
      </section>

      {/* HOUSE CATEGORIES */}

      <section className="bg-[#F7F9F7] px-5 py-16 sm:py-20 lg:px-8 lg:py-24">

        <div className="mx-auto max-w-7xl">

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">

            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#15956F]">
                Explore by category
              </p>

              <h2 className="mt-3 text-3xl font-black tracking-tight text-[#142C26] sm:text-4xl">
                Find your kind of space.
              </h2>

              <p className="mt-4 max-w-xl leading-7 text-slate-500">
                Whether you're looking for a simple bedsitter
                or a spacious family home, your next place
                could be here.
              </p>
            </div>

            <Link
              href="/rentals"
              className="inline-flex items-center gap-2 font-extrabold text-[#15956F] transition hover:gap-3"
            >
              View all properties <span>→</span>
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {houseTypes.map((house) => (
              <Link
                key={house.count}
                href="/rentals"
                className="group relative isolate min-h-[330px] overflow-hidden rounded-2xl bg-slate-200 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >

                <div
                  className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-110"
                  style={{
                    backgroundImage: `url('${house.image}')`,
                  }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/5" />

                <div className="absolute left-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/50 bg-white/20 text-xs font-extrabold text-white backdrop-blur-md">
                  {house.count}
                </div>

                <div className="absolute inset-x-0 bottom-0 p-6">

                  <h3 className="text-2xl font-black text-white">
                    {house.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-white/80">
                    {house.description}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/30 pt-4">
                    <span className="text-sm font-bold text-white">
                      Explore homes
                    </span>

                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#B7E36B] text-lg font-bold text-[#142C26] transition group-hover:translate-x-1">
                      →
                    </span>
                  </div>
                </div>
              </Link>
            ))}

          </div>
        </div>
      </section>

      {/* DISCOVER SECTION */}

      <section className="px-5 py-16 lg:px-8 lg:py-24">

        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">

          <div className="relative min-h-[350px] overflow-hidden rounded-[2rem] sm:min-h-[480px]">

            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1400&q=90')",
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#102D23]/60 to-transparent" />

            <div className="absolute bottom-7 left-7 right-7 text-white sm:bottom-10 sm:left-10">
              <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
                Your next move starts here
              </span>

              <h3 className="mt-5 max-w-md text-3xl font-black leading-tight sm:text-4xl">
                A better way to discover your next home.
              </h3>
            </div>
          </div>

          <div className="max-w-xl">

            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#15956F]">
              Why Vacant Rentals?
            </p>

            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-[#142C26] sm:text-5xl">
              House hunting,
              <span className="text-[#15956F]"> made simpler.</span>
            </h2>

            <p className="mt-6 leading-8 text-slate-500">
              Finding a rental shouldn't feel like a full-time
              job. VACANT RENTALS brings available homes
              together in one place, helping you explore
              options and take the next step with confidence.
            </p>

            <div className="mt-9 space-y-6">

              <div className="flex gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl text-[#15956F]">
                  ⌕
                </span>

                <div>
                  <h3 className="font-extrabold text-[#142C26]">
                    Search with ease
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Narrow down your options by location,
                    property type and rental budget.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl text-[#15956F]">
                  ◈
                </span>

                <div>
                  <h3 className="font-extrabold text-[#142C26]">
                    Explore different spaces
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Browse different kinds of homes and
                    compare the options available.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl text-[#15956F]">
                  ✓
                </span>

                <div>
                  <h3 className="font-extrabold text-[#142C26]">
                    Take the next step
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Find property contact information and
                    move closer to your next home.
                  </p>
                </div>
              </div>

            </div>

            <Link
              href="/rentals"
              className="mt-10 inline-flex items-center gap-3 rounded-xl bg-[#15956F] px-7 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-1 hover:bg-[#107B5C]"
            >
              Start exploring <span className="text-lg">→</span>
            </Link>

          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}

      <section
        id="how-it-works"
        className="bg-[#F7F9F7] px-5 py-20 lg:px-8 lg:py-24"
      >

        <div className="mx-auto max-w-7xl">

          <div className="mx-auto max-w-2xl text-center">

            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#15956F]">
              Simple from start to finish
            </p>

            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#142C26] sm:text-4xl">
              Three steps to your next home.
            </h2>

            <p className="mt-4 leading-7 text-slate-500">
              We've made discovering rental homes easier.
              Here's how to get started.
            </p>

          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">

            {steps.map((step, index) => (
              <div
                key={step.number}
                className="relative rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >

                <div className="flex items-center justify-between">

                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#123B32] text-2xl text-white">
                    {step.icon}
                  </span>

                  <span className="text-4xl font-black text-emerald-50">
                    {step.number}
                  </span>

                </div>

                <h3 className="mt-7 text-xl font-extrabold text-[#142C26]">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {step.description}
                </p>

                {index !== 2 && (
                  <div className="absolute -right-5 top-10 z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-slate-100 bg-white text-lg text-[#15956F] shadow-sm md:flex">
                    →
                  </div>
                )}

              </div>
            ))}

          </div>
        </div>
      </section>

      {/* LANDLORD CTA */}

      <section className="px-5 py-16 lg:px-8 lg:py-24">

        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#123B32]">

          <div
            className="absolute inset-0 bg-cover bg-center opacity-20"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1600&q=85')",
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#102D23] via-[#102D23]/95 to-[#102D23]/60" />

          <div className="relative flex flex-col justify-between gap-10 px-7 py-14 sm:px-12 lg:flex-row lg:items-center lg:px-16 lg:py-20">

            <div className="max-w-2xl">

              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#B7E36B]">
                For property owners
              </p>

              <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl">
                Have a vacant property?
                <span className="text-[#B7E36B]">
                  {" "}Let's find your next tenant.
                </span>
              </h2>

              <p className="mt-5 max-w-xl leading-7 text-white/70">
                Showcase your available rental property
                and connect with people actively looking
                for a place to call home.
              </p>

            </div>

            <div className="shrink-0">

              <Link
                href="/login?role=landlord"
                className="inline-flex items-center gap-3 rounded-xl bg-[#B7E36B] px-7 py-4 text-sm font-extrabold text-[#142C26] shadow-xl transition hover:-translate-y-1 hover:bg-lime-200"
              >
                List your property <span className="text-lg">→</span>
              </Link>

              <p className="mt-4 text-sm text-white/60">
                Already have an account? Log in to continue.
              </p>

            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="bg-[#10251F] px-5 pb-8 pt-14 text-white lg:px-8">

        <div className="mx-auto grid max-w-7xl gap-12 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-4">

          <div className="lg:col-span-2">

            <Link href="/" className="inline-flex items-center gap-2.5">

              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B7E36B] text-2xl font-black text-[#142C26]">
                V
              </span>

              <span className="text-xl font-black tracking-tight">
                VACANT<span className="text-[#B7E36B]">RENTALS</span>
              </span>

            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-white/55">
              Helping people discover rental homes
              and helping property owners connect
              with their next tenants.
            </p>

            <p className="mt-5 text-xs font-semibold text-[#B7E36B]">
              Find a place. Feel at home.
            </p>

          </div>

          <div>

            <h3 className="text-sm font-extrabold text-white">
              Explore
            </h3>

            <div className="mt-5 flex flex-col gap-4 text-sm text-white/60">

              <Link href="/" className="transition hover:text-[#B7E36B]">
                Home
              </Link>

              <Link href="/rentals" className="transition hover:text-[#B7E36B]">
                Find a house
              </Link>

              <a href="#how-it-works" className="transition hover:text-[#B7E36B]">
                How it works
              </a>

              <Link href="/feedback" className="transition hover:text-[#B7E36B]">
                Feedback
              </Link>

            </div>
          </div>

          <div>

            <h3 className="text-sm font-extrabold text-white">
              Get started
            </h3>

            <div className="mt-5 flex flex-col gap-4 text-sm text-white/60">

              <Link href="/login" className="transition hover:text-[#B7E36B]">
                Login / Register
              </Link>

              <Link href="/login?role=landlord" className="transition hover:text-[#B7E36B]">
                List your property
              </Link>

              <Link href="/dashboard" className="transition hover:text-[#B7E36B]">
                Dashboard
              </Link>

              <Link href="/profile" className="transition hover:text-[#B7E36B]">
                My profile
              </Link>

            </div>
          </div>

        </div>

        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 pt-7 text-xs text-white/40 sm:flex-row">

          <p>
            © {new Date().getFullYear()} VACANT RENTALS. All rights reserved.
          </p>

          <p>
            Made for easier house hunting in Kenya.
          </p>

        </div>
      </footer>
    </main>
  );
}
