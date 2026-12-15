
"use client";

import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Rental = {
  unit_id: string;
  property_id: string;
  property_name: string;
  county: string;
  town: string;
  estate: string | null;
  property_type: string;
  monthly_rent: number;
  bedrooms: number;
  bathrooms: number;
  listing_created_at: string;
  image_urls: string[];
  verification_status: string | null;
};

type SearchFilters = {
  county: string;
  town: string;
  estate: string;
  propertyType: string;
  minRent: string;
  maxRent: string;
};

const counties = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet",
  "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado",
  "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga",
  "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia",
  "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit",
  "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi",
  "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua",
  "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River",
  "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu",
  "Vihiga", "Wajir", "West Pokot"
];

const houseTypes = [
  "Single Room",
  "Bedsitter",
  "Studio",
  "1 Bedroom",
  "2 Bedroom",
  "3 Bedroom",
  "Family Homes"
];

const emptyFilters: SearchFilters = {
  county: "",
  town: "",
  estate: "",
  propertyType: "",
  minRent: "",
  maxRent: ""
};

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100";

function isNewListing(createdAt: string) {
  const listedTime = new Date(createdAt).getTime();
  const currentTime = Date.now();
  const sevenDays = 7 * 24 * 60 * 60 * 1000;

  return (
    Number.isFinite(listedTime) &&
    listedTime <= currentTime &&
    currentTime - listedTime <= sevenDays
  );
}

function FilterLabel({ children }: { children: ReactNode }) {
  return (
    <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-700">
      {children}
    </label>
  );
}

function RentalPhotoGallery({
  imageUrls,
  propertyName
}: {
  imageUrls: string[];
  propertyName: string;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const hasImages = imageUrls.length > 0;

  function previousImage() {
    setCurrentIndex((current) =>
      current === 0 ? imageUrls.length - 1 : current - 1
    );
    setImageFailed(false);
  }

  function nextImage() {
    setCurrentIndex((current) =>
      current === imageUrls.length - 1 ? 0 : current + 1
    );
    setImageFailed(false);
  }

  return (
    <div className="group relative h-64 w-full overflow-hidden bg-slate-100 sm:h-60">
      {hasImages && !imageFailed ? (
        <img
          src={imageUrls[currentIndex]}
          alt={`${propertyName} rental property`}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-200 text-emerald-800">
          <span className="text-6xl">⌂</span>
          <span className="mt-3 text-xs font-extrabold tracking-widest">
            VACANT RENTALS
          </span>
          <span className="mt-1 text-xs text-slate-600">
            Property image unavailable
          </span>
        </div>
      )}

      {hasImages && imageUrls.length > 1 && !imageFailed && (
        <>
          <button
            type="button"
            onClick={previousImage}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/65 text-xl text-white shadow-lg backdrop-blur transition hover:bg-slate-950"
          >
            ‹
          </button>

          <button
            type="button"
            onClick={nextImage}
            aria-label="Next image"
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/65 text-xl text-white shadow-lg backdrop-blur transition hover:bg-slate-950"
          >
            ›
          </button>

          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {imageUrls.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => {
                  setCurrentIndex(index);
                  setImageFailed(false);
                }}
                aria-label={`Show image ${index + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  currentIndex === index ? "w-6 bg-white" : "w-1.5 bg-white/60"
                }`}
              />
            ))}
          </div>

          <span className="absolute right-3 top-3 rounded-lg bg-slate-950/65 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
            {currentIndex + 1} / {imageUrls.length}
          </span>
        </>
      )}
    </div>
  );
}

function normalizePropertyType(value: string) {
  const normalized = value.trim().toLowerCase();

  if (normalized === "bedsitters") return "Bedsitter";
  if (normalized === "studios") return "Studio";
  if (normalized === "one bedroom") return "1 Bedroom";
  if (normalized === "two bedroom") return "2 Bedroom";
  if (normalized === "three bedroom") return "3 Bedroom";

  return value;
}

export default function RentalsPage() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [filters, setFilters] = useState<SearchFilters>(emptyFilters);
  const [sortOrder, setSortOrder] = useState("recommended");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function searchRentals(searchFilters: SearchFilters) {
    setLoading(true);
    setError("");

    const minRent = searchFilters.minRent
      ? Number(searchFilters.minRent)
      : null;

    const maxRent = searchFilters.maxRent
      ? Number(searchFilters.maxRent)
      : null;

    if (
      (minRent !== null && (!Number.isFinite(minRent) || minRent < 0)) ||
      (maxRent !== null && (!Number.isFinite(maxRent) || maxRent < 0))
    ) {
      setError("Please enter a valid rental budget.");
      setLoading(false);
      return;
    }

    if (minRent !== null && maxRent !== null && minRent > maxRent) {
      setError("Minimum rent cannot be greater than maximum rent.");
      setLoading(false);
      return;
    }

    try {
      const isFamilyHomes =
        searchFilters.propertyType.trim().toLowerCase() === "family homes";

      const rpcPropertyType = isFamilyHomes
        ? null
        : normalizePropertyType(searchFilters.propertyType) || null;

      const { data, error: searchError } = await supabase.rpc(
        "search_vacant_rentals",
        {
          p_county: searchFilters.county || null,
          p_town: searchFilters.town.trim() || null,
          p_property_type: rpcPropertyType,
          p_min_rent: minRent,
          p_max_rent: maxRent
        }
      );

      if (searchError) {
        console.error(searchError);
        setError("Unable to load rentals. Please try again.");
        setRentals([]);
        return;
      }

      const rentalRows = (data || []) as Omit<Rental, "image_urls">[];

      if (rentalRows.length === 0) {
        setRentals([]);
        return;
      }

      const propertyIds = [
        ...new Set(rentalRows.map((rental) => rental.property_id))
      ];

      const { data: imageData, error: imageError } = await supabase
        .from("property_images")
        .select("property_id, storage_path")
        .in("property_id", propertyIds)
        .order("created_at", { ascending: true });

      if (imageError) {
        console.error("Could not load property images:", imageError);
      }

      const imageMap: Record<string, string[]> = {};

      (imageData || []).forEach((image) => {
        const { data: publicUrlData } = supabase.storage
          .from("property-photos")
          .getPublicUrl(image.storage_path);

        if (!imageMap[image.property_id]) {
          imageMap[image.property_id] = [];
        }

        imageMap[image.property_id].push(publicUrlData.publicUrl);
      });

      const rentalsWithImages: Rental[] = rentalRows.map((rental) => ({
        ...rental,
        image_urls: imageMap[rental.property_id] || []
      }));

      setRentals(rentalsWithImages);
    } catch (searchException) {
      console.error(searchException);
      setError("Something went wrong while loading rentals.");
      setRentals([]);
    } finally {
      setLoading(false);
    }
  }

  // Read the search values passed from the homepage.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const incomingType = params.get("property_type") || "";
    const initialFilters: SearchFilters = {
      county: params.get("county") || "",
      town: params.get("town") || "",
      estate: params.get("estate") || "",
      propertyType: normalizePropertyType(incomingType),
      minRent: params.get("min_rent") || "",
      maxRent: params.get("max_rent") || ""
    };

    setFilters(initialFilters);
    searchRentals(initialFilters);
    // Initial search is intentionally run once when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateFilter(field: keyof SearchFilters, value: string) {
    setFilters((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    searchRentals(filters);
  }

  function clearFilters() {
    setFilters(emptyFilters);
    setSortOrder("recommended");
    searchRentals(emptyFilters);
    window.history.replaceState({}, "", "/rentals");
  }

  function quickBudget(amount: number) {
    const updatedFilters = {
      ...filters,
      minRent: "",
      maxRent: String(amount)
    };

    setFilters(updatedFilters);
    searchRentals(updatedFilters);
  }

  const filteredRentals = rentals.filter((rental) => {
    if (
      filters.estate.trim() &&
      !(rental.estate || "")
        .toLowerCase()
        .includes(filters.estate.trim().toLowerCase())
    ) {
      return false;
    }

    if (
      filters.propertyType.trim().toLowerCase() === "family homes" &&
      Number(rental.bedrooms) < 2
    ) {
      return false;
    }

    return true;
  });

  const sortedRentals = [...filteredRentals].sort((a, b) => {
    if (sortOrder === "lowest") {
      return Number(a.monthly_rent) - Number(b.monthly_rent);
    }

    if (sortOrder === "highest") {
      return Number(b.monthly_rent) - Number(a.monthly_rent);
    }

    return (
      new Date(b.listing_created_at).getTime() -
      new Date(a.listing_created_at).getTime()
    );
  });

  const activeFilters = Object.values(filters).filter(
    (value) => value.trim() !== ""
  ).length;

  return (
    <main className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-xl font-black text-white shadow-lg shadow-emerald-700/20">
              V
            </span>
            <span className="text-lg font-black tracking-tight text-slate-950 sm:text-xl">
              VACANT<span className="text-emerald-700"> RENTALS</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-bold md:flex">
            <Link href="/" className="text-slate-600 transition hover:text-emerald-700">
              Home
            </Link>
            <Link href="/rentals" className="text-emerald-700">
              Find a House
            </Link>
            <Link href="/feedback" className="text-slate-600 transition hover:text-emerald-700">
              Feedback
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-emerald-700 px-5 py-3 text-white shadow-md shadow-emerald-700/15 transition hover:bg-emerald-800"
            >
              Login / Account
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-xl font-bold text-slate-950 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-5 py-5 shadow-lg md:hidden">
            <div className="flex flex-col gap-4 text-sm font-bold text-slate-700">
              <Link href="/" onClick={() => setMobileMenuOpen(false)}>Home</Link>
              <Link href="/rentals" onClick={() => setMobileMenuOpen(false)} className="text-emerald-700">
                Find a House
              </Link>
              <Link href="/feedback" onClick={() => setMobileMenuOpen(false)}>Feedback</Link>
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>Login / Account</Link>
            </div>
          </div>
        )}
      </nav>

      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-emerald-800">
        <div className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-lime-300/15 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-extrabold uppercase tracking-widest text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-lime-300" />
              Your next home starts here
            </div>

            <h1 className="text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find a place
              <br />
              <span className="text-lime-300">to call home.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-emerald-50 sm:text-lg">
              Explore available rental houses across Kenya. Compare prices,
              discover new neighbourhoods and find a space that fits your life
              and budget.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4 text-sm font-semibold text-white">
              <span>✓ Browse available rentals</span>
              <span>✓ Compare monthly rent</span>
              <span>✓ Find verified properties</span>
            </div>
          </div>

          <div className="mt-12 grid max-w-2xl grid-cols-3 gap-3 sm:gap-5">
            {[
              { value: "47", label: "Counties covered" },
              { value: "6+", label: "House categories" },
              { value: "Kenya", label: "Nationwide search" }
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/15 bg-white/10 p-4 shadow-lg backdrop-blur"
              >
                <p className="text-2xl font-black text-white">{item.value}</p>
                <p className="mt-1 text-xs font-medium text-emerald-100">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSearch}
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_20px_60px_rgba(15,23,42,0.10)] sm:p-7 lg:p-8"
        >
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
                Search rentals
              </p>
              <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
                What are you looking for?
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800">
              {activeFilters} filters selected
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <FilterLabel>County</FilterLabel>
              <select value={filters.county} onChange={(e) => updateFilter("county", e.target.value)} className={fieldClass}>
                <option value="">All Counties</option>
                {counties.map((county) => <option key={county} value={county}>{county}</option>)}
              </select>
            </div>

            <div>
              <FilterLabel>Town</FilterLabel>
              <input type="text" value={filters.town} onChange={(e) => updateFilter("town", e.target.value)} placeholder="e.g. Nairobi, Kericho" className={fieldClass} />
            </div>

            <div>
              <FilterLabel>Estate / Neighbourhood</FilterLabel>
              <input type="text" value={filters.estate} onChange={(e) => updateFilter("estate", e.target.value)} placeholder="Enter estate name" className={fieldClass} />
            </div>

            <div>
              <FilterLabel>House Type</FilterLabel>
              <select value={filters.propertyType} onChange={(e) => updateFilter("propertyType", e.target.value)} className={fieldClass}>
                <option value="">All House Types</option>
                {houseTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>

            <div>
              <FilterLabel>Minimum Rent (KSh)</FilterLabel>
              <input type="number" min="0" value={filters.minRent} onChange={(e) => updateFilter("minRent", e.target.value)} placeholder="Minimum budget" className={fieldClass} />
            </div>

            <div>
              <FilterLabel>Maximum Rent (KSh)</FilterLabel>
              <input type="number" min="0" value={filters.maxRent} onChange={(e) => updateFilter("maxRent", e.target.value)} placeholder="Maximum budget" className={fieldClass} />
            </div>
          </div>

          <div className="mt-7 border-t border-slate-100 pt-6">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Quick budget</p>
            <div className="flex flex-wrap gap-2">
              {[5000, 10000, 15000, 20000].map((amount) => {
                const selected = filters.maxRent === String(amount) && !filters.minRent;
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => quickBudget(amount)}
                    className={`rounded-full border px-4 py-2.5 text-xs font-extrabold transition ${
                      selected
                        ? "border-emerald-700 bg-emerald-700 text-white shadow-md"
                        : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
                    }`}
                  >
                    Under KSh {amount.toLocaleString()}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row">
            <button type="submit" disabled={loading} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-8 py-4 text-sm font-black text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Searching..." : "⌕ Find Available Houses"}
            </button>
            <button type="button" onClick={clearFilters} className="rounded-xl border border-slate-200 px-7 py-4 text-sm font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800">
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">Explore available homes</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Find your next home</h2>
            <p className="mt-2 text-sm font-medium text-slate-600">
              {loading
                ? "Finding available properties..."
                : `${sortedRentals.length} matching rental${sortedRentals.length === 1 ? "" : "s"} found`}
              {activeFilters > 0 && !loading && <span> · {activeFilters} active filters</span>}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="sort-rentals" className="whitespace-nowrap text-xs font-bold text-slate-700">Sort by</label>
            <select id="sort-rentals" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100">
              <option value="recommended">Recommended</option>
              <option value="lowest">Lowest Rent</option>
              <option value="highest">Highest Rent</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-7 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            <p className="font-extrabold">Something went wrong</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                <div className="h-64 animate-pulse bg-slate-200" />
                <div className="space-y-4 p-5">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
                  <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
                  <div className="h-12 animate-pulse rounded-xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : sortedRentals.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-5 py-20 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-4xl text-emerald-800">⌂</div>
            <h3 className="mt-6 text-xl font-black text-slate-950 sm:text-2xl">No rental houses found</h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
              We couldn&apos;t find houses matching your current search. Try another town, adjust your budget or clear your filters.
            </p>
            <button type="button" onClick={clearFilters} className="mt-7 rounded-xl bg-emerald-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-800">
              Clear Search Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sortedRentals.map((rental) => (
              <article key={rental.unit_id} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_5px_25px_rgba(15,23,42,0.05)] transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_20px_45px_rgba(16,185,129,0.12)]">
                <div className="relative">
                  <RentalPhotoGallery imageUrls={rental.image_urls} propertyName={rental.property_name} />
                  {isNewListing(rental.listing_created_at) && (
                    <span className="absolute left-4 top-4 rounded-full bg-emerald-800 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white shadow-lg">✨ New Listing</span>
                  )}
                  {rental.verification_status === "verified" && (
                    <span className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full border border-white/80 bg-white px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-green-700 shadow-lg">
                      ✓ Verified
                    </span>
                  )}
                </div>

                <div className="p-5 sm:p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800">{rental.property_type}</span>
                    <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-green-700">
                      <span className="h-2 w-2 rounded-full bg-green-500" /> Available
                    </span>
                  </div>

                  <h3 className="line-clamp-1 text-xl font-black tracking-tight text-slate-950">{rental.property_name}</h3>
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-600">
                    <span className="text-emerald-700">⌖</span>
                    <span className="line-clamp-1">{rental.estate ? `${rental.estate}, ` : ""}{rental.town}, {rental.county}</span>
                  </p>

                  <div className="mt-5 flex items-center gap-5 border-b border-slate-100 pb-5 text-xs font-semibold text-slate-600">
                    <span className="flex items-center gap-2"><span className="text-lg">🛏</span>{rental.bedrooms} Bedrooms</span>
                    <span className="flex items-center gap-2"><span className="text-lg">🚿</span>{rental.bathrooms} Bathrooms</span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Monthly rent</p>
                      <p className="mt-1 text-xl font-black tracking-tight text-emerald-800">KSh {Number(rental.monthly_rent).toLocaleString()}</p>
                    </div>
                    <Link href={`/property/${rental.unit_id}`} className="rounded-xl bg-emerald-700 px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-emerald-700/15 transition hover:bg-emerald-800 sm:px-5">
                      View House →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 to-emerald-900 px-6 py-10 shadow-xl sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-lime-300">Have a vacant property?</p>
              <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">Your next tenant could be here.</h2>
              <p className="mt-3 text-sm leading-6 text-emerald-100">
                List your rental property on VACANT RENTALS and connect with people searching for their next home.
              </p>
            </div>
            <Link href="/add-property" className="shrink-0 rounded-xl bg-white px-7 py-4 text-sm font-black text-emerald-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-emerald-50">
              List Your Property →
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-emerald-950 bg-slate-950 px-4 py-10 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-8 sm:flex-row">
            <div className="max-w-sm">
              <Link href="/" className="text-xl font-black tracking-tight text-white">
                VACANT<span className="text-lime-300"> RENTALS</span>
              </Link>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Helping you discover available rental homes across Kenya. Find a space that fits your lifestyle and budget.
              </p>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-lime-300">Explore</p>
              <div className="mt-4 flex flex-col gap-3 text-sm font-medium text-slate-300">
                <Link href="/" className="transition hover:text-white">Home</Link>
                <Link href="/rentals" className="transition hover:text-white">Find a House</Link>
                <Link href="/add-property" className="transition hover:text-white">List Property</Link>
                <Link href="/feedback" className="transition hover:text-white">Send Feedback</Link>
                <Link href="/login" className="transition hover:text-white">Login</Link>
              </div>
            </div>
          </div>
          <div className="mt-10 border-t border-white/10 pt-6 text-xs text-slate-400">
            © 2026 VACANT RENTALS. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
}
