
"use client";

import { useEffect, useState } from "react";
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
  "3 Bedroom"
];

const emptyFilters: SearchFilters = {
  county: "",
  town: "",
  estate: "",
  propertyType: "",
  minRent: "",
  maxRent: ""
};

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
    <div className="relative h-56 w-full overflow-hidden bg-gray-100">
      {hasImages && !imageFailed ? (
        <img
          src={imageUrls[currentIndex]}
          alt={propertyName}
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-6xl">
          🏠
        </div>
      )}

      {hasImages && imageUrls.length > 1 && (
        <>
          <button
            onClick={previousImage}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3 py-2 text-white hover:bg-black/80"
          >
            ❮
          </button>

          <button
            onClick={nextImage}
            aria-label="Next image"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3 py-2 text-white hover:bg-black/80"
          >
            ❯
          </button>

          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
            {imageUrls.map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  setCurrentIndex(index);
                  setImageFailed(false);
                }}
                aria-label={`Show image ${index + 1}`}
                className={`h-2.5 w-2.5 rounded-full ${
                  currentIndex === index ? "bg-white" : "bg-white/50"
                }`}
              />
            ))}
          </div>

          <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
            {currentIndex + 1}/{imageUrls.length}
          </div>
        </>
      )}
    </div>
  );
}

export default function RentalsPage() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [filters, setFilters] = useState<SearchFilters>(emptyFilters);
  const [sortOrder, setSortOrder] = useState("recommended");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      minRent !== null &&
      maxRent !== null &&
      minRent > maxRent
    ) {
      setError("Minimum rent cannot be greater than maximum rent.");
      setLoading(false);
      return;
    }

    const { data, error: searchError } = await supabase.rpc(
      "search_vacant_rentals",
      {
        p_county: searchFilters.county || null,
        p_town: searchFilters.town.trim() || null,
        p_property_type: searchFilters.propertyType || null,
        p_min_rent: minRent,
        p_max_rent: maxRent
      }
    );

    if (searchError) {
      console.error(searchError);
      setError("Unable to load rentals. Please try again.");
      setRentals([]);
      setLoading(false);
      return;
    }

    const rentalRows = (data || []) as Omit<
      Rental,
      "image_urls"
    >[];

    if (rentalRows.length === 0) {
      setRentals([]);
      setLoading(false);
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
      verification_status: rental.verification_status,
      image_urls: imageMap[rental.property_id] || []
    }));

    setRentals(rentalsWithImages);
    setLoading(false);
  }

  useEffect(() => {
    searchRentals(emptyFilters);
  }, []);

  function updateFilter(
    field: keyof SearchFilters,
    value: string
  ) {
    setFilters((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    searchRentals(filters);
  }

  function clearFilters() {
    setFilters(emptyFilters);
    searchRentals(emptyFilters);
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
    if (!filters.estate.trim()) return true;

    return (rental.estate || "")
      .toLowerCase()
      .includes(filters.estate.trim().toLowerCase());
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
    <main className="min-h-screen bg-gray-50">
      <nav className="sticky top-0 z-40 border-b bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-2xl font-black text-blue-700">
            VACANT RENTALS
          </Link>

          <div className="flex items-center gap-5 text-sm font-semibold">
            <Link href="/" className="text-gray-600 hover:text-blue-700">
              Home
            </Link>

            <Link href="/feedback" className="text-gray-600 hover:text-blue-700">
              Feedback
            </Link>

            <Link href="/login" className="text-gray-600 hover:text-blue-700">
              Login
            </Link>
          </div>
        </div>
      </nav>

      <section className="bg-blue-700 px-4 py-14 text-center text-white">
        <h1 className="text-3xl font-black md:text-5xl">
          Find a Place to Call Home
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-blue-100">
          Discover available rental houses across Kenya at prices that suit
          your budget.
        </p>
      </section>

      <section className="mx-auto -mt-8 max-w-7xl px-4">
        <form
          onSubmit={handleSearch}
          className="rounded-2xl bg-white p-5 shadow-lg md:p-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                County
              </label>
              <select
                value={filters.county}
                onChange={(e) => updateFilter("county", e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3 text-gray-800"
              >
                <option value="">All Counties</option>
                {counties.map((county) => (
                  <option key={county} value={county}>
                    {county}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Town
              </label>
              <input
                type="text"
                value={filters.town}
                onChange={(e) => updateFilter("town", e.target.value)}
                placeholder="e.g. Nairobi, Kericho"
                className="w-full rounded-lg border border-gray-300 p-3 text-gray-800"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Estate
              </label>
              <input
                type="text"
                value={filters.estate}
                onChange={(e) => updateFilter("estate", e.target.value)}
                placeholder="Enter estate"
                className="w-full rounded-lg border border-gray-300 p-3 text-gray-800"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                House Type
              </label>
              <select
                value={filters.propertyType}
                onChange={(e) =>
                  updateFilter("propertyType", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 p-3 text-gray-800"
              >
                <option value="">All House Types</option>
                {houseTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Minimum Rent (KSh)
              </label>
              <input
                type="number"
                min="0"
                value={filters.minRent}
                onChange={(e) => updateFilter("minRent", e.target.value)}
                placeholder="Minimum"
                className="w-full rounded-lg border border-gray-300 p-3 text-gray-800"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Maximum Rent (KSh)
              </label>
              <input
                type="number"
                min="0"
                value={filters.maxRent}
                onChange={(e) => updateFilter("maxRent", e.target.value)}
                placeholder="Maximum"
                className="w-full rounded-lg border border-gray-300 p-3 text-gray-800"
              />
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-3 text-sm font-semibold text-gray-700">
              Quick Budget
            </p>

            <div className="flex flex-wrap gap-2">
              {[5000, 10000, 15000, 20000].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => quickBudget(amount)}
                  className="rounded-full border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                >
                  Under KSh {amount.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-700 px-8 py-3 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {loading ? "Searching..." : "Find Houses"}
            </button>

            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-gray-300 px-8 py-3 font-bold text-gray-700 hover:bg-gray-100"
            >
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900">
              Available Rental Houses
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {sortedRentals.length} matching rental
              {sortedRentals.length === 1 ? "" : "s"}
              {activeFilters > 0 && ` · ${activeFilters} active filters`}
            </p>
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white p-3 text-sm text-gray-700"
          >
            <option value="recommended">Recommended</option>
            <option value="lowest">Lowest Rent</option>
            <option value="highest">Highest Rent</option>
          </select>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-gray-500">
            Loading available houses...
          </div>
        ) : sortedRentals.length === 0 ? (
          <div className="rounded-2xl bg-white px-5 py-16 text-center shadow-sm">
            <div className="text-5xl">🏠</div>
            <h3 className="mt-4 text-xl font-bold text-gray-800">
              No rental houses found
            </h3>
            <p className="mt-2 text-gray-500">
              Try changing your search filters.
            </p>
            <button
              onClick={clearFilters}
              className="mt-5 rounded-lg bg-blue-700 px-6 py-3 font-bold text-white"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {sortedRentals.map((rental) => (
              <article
                key={rental.unit_id}
                className="overflow-hidden rounded-2xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative">
                  <RentalPhotoGallery
                    imageUrls={rental.image_urls}
                    propertyName={rental.property_name}
                  />

                  {isNewListing(rental.listing_created_at) && (
                    <span className="absolute left-3 top-3 z-20 rounded-full bg-amber-400 px-3 py-2 text-xs font-black text-gray-950 shadow-lg">
                      ✨ NEW LISTING
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                        {rental.property_type}
                      </span>

                      {rental.verification_status === "verified" && (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                          ✓ VERIFIED PROPERTY
                        </span>
                      )}
                    </div>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                      AVAILABLE
                    </span>
                  </div>

                  <h3 className="text-xl font-black text-gray-900">
                    {rental.property_name}
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    📍 {rental.estate ? `${rental.estate}, ` : ""}
                    {rental.town}, {rental.county}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                    <span>🛏️ {rental.bedrooms} Bedrooms</span>
                    <span>🚿 {rental.bathrooms} Bathrooms</span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
                    <div>
                      <p className="text-xs text-gray-500">Monthly Rent</p>
                      <p className="text-xl font-black text-blue-700">
                        KSh {Number(rental.monthly_rent).toLocaleString()}
                      </p>
                    </div>

                    <Link
                      href={`/property/${rental.unit_id}`}
                      className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-bold text-white hover:bg-blue-800"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="bg-gray-900 px-4 py-8 text-center text-sm text-gray-400">
        <div className="flex flex-wrap justify-center gap-6">
          <Link href="/" className="hover:text-white">
            Home
          </Link>
          <Link href="/feedback" className="hover:text-white">
            Send Feedback
          </Link>
          <Link href="/login" className="hover:text-white">
            Login
          </Link>
        </div>

        <p className="mt-5">
          © 2026 VACANT RENTALS. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
