
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type RentalDetails = {
  unit_id: string;
  property_id: string;
  property_name: string;
  building_description: string | null;
  county: string;
  town: string;
  estate: string | null;
  address: string | null;
  unit_number: string;
  property_type: string;
  unit_description: string | null;
  bedrooms: number;
  bathrooms: number;
  monthly_rent: number;
  deposit_required: boolean;
  deposit_amount: number | null;
  status: string;
  contact_phone: string | null;
  image_paths: string[];
};

export default function PropertyDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const unitId = params.unitId as string;

  const [property, setProperty] = useState<RentalDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [images, setImages] = useState<string[]>([]);
  const [verificationStatus, setVerificationStatus] =
    useState("unverified");

  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [reportCategory, setReportCategory] = useState("fake_listing");
  const [reportDescription, setReportDescription] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportNotice, setReportNotice] = useState("");
  const [reportError, setReportError] = useState("");

  // Load property details for both logged-in and logged-out visitors.
  useEffect(() => {
    let active = true;

    async function loadProperty() {
      try {
        setLoading(true);
        setError("");

        // Check whether the visitor is logged in.
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) {
          throw new Error(sessionError.message);
        }

        if (active) {
          setIsLoggedIn(!!sessionData.session);
        }

        // Load public property details.
        // The Supabase function controls whether the phone number
        // is returned depending on the visitor's login status.
        const { data, error: detailsError } = await supabase.rpc(
          "get_rental_details",
          { p_unit_id: unitId }
        );

        if (detailsError) {
          console.error("RENTAL DETAILS ERROR:", detailsError);

          throw new Error(
            `Could not load house details: ${detailsError.message}`
          );
        }

        const rental = Array.isArray(data) ? data[0] : data;

        if (!rental) {
          throw new Error(
            "This house could not be found or is no longer available."
          );
        }

        if (!active) return;

        setProperty(rental as RentalDetails);

        // Load property verification status.
        const { data: verificationData, error: verificationError } =
          await supabase
            .from("properties")
            .select("verification_status")
            .eq("id", rental.property_id)
            .maybeSingle();

        if (verificationError) {
          console.error("VERIFICATION ERROR:", verificationError);

          throw new Error(
            `Could not load verification status: ${verificationError.message}`
          );
        }

        if (active) {
          setVerificationStatus(
            verificationData?.verification_status || "unverified"
          );
        }

        // Load property photos.
        const imagePaths: string[] = rental.image_paths || [];

        if (imagePaths.length > 0) {
          const signedImages = await Promise.all(
            imagePaths.map(async (path: string) => {
              const { data: signedData, error: imageError } =
                await supabase.storage
                  .from("property-photos")
                  .createSignedUrl(path, 3600);

              if (imageError) {
                console.error("IMAGE ERROR:", imageError);
                return "";
              }

              return signedData?.signedUrl || "";
            })
          );

          if (active) {
            setImages(signedImages.filter(Boolean));
          }
        }
      } catch (err) {
        console.error("PROPERTY DETAILS ERROR:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (unitId) {
      loadProperty();
    }

    return () => {
      active = false;
    };
  }, [unitId]);

  // Submit a property report. Login is required.
  async function submitReport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setReportError("");
    setReportNotice("");

    if (!property) return;

    if (reportDescription.trim().length < 5) {
      setReportError(
        "Please explain the problem in at least 5 characters."
      );
      return;
    }

    setReportSubmitting(true);

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) {
        throw new Error(sessionError.message);
      }

      if (!sessionData.session) {
        router.push(
          `/login?redirect=${encodeURIComponent(`/property/${unitId}`)}`
        );

        return;
      }

      const user = sessionData.session.user;

      const { error: insertError } = await supabase
        .from("property_reports")
        .insert({
          property_id: property.property_id,
          unit_id: property.unit_id,
          reporter_id: user.id,
          category: reportCategory,
          description: reportDescription.trim(),
          status: "new",
        });

      if (insertError) {
        throw insertError;
      }

      setReportDescription("");
      setReportCategory("fake_listing");

      setReportNotice(
        "Thank you. Your report has been submitted for review."
      );
    } catch (err) {
      console.error("REPORT ERROR:", err);

      setReportError(
        err instanceof Error
          ? err.message
          : "Your report could not be submitted. Please try again."
      );
    } finally {
      setReportSubmitting(false);
    }
  }

  // Loading screen.
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-lg font-semibold text-gray-600">
          Loading house details...
        </p>
      </main>
    );
  }

  // Error screen.
  if (error || !property) {
    return (
      <main className="min-h-screen bg-gray-50 px-6 py-20 text-center">
        <h1 className="text-2xl font-black">House Details</h1>

        <p className="mt-4 text-red-600">
          {error || "House not found."}
        </p>

        <Link
          href="/rentals"
          className="mt-6 inline-block rounded-lg bg-emerald-700 px-6 py-3 font-bold text-white"
        >
          Back to Rentals
        </Link>
      </main>
    );
  }

  // Prepare landlord contact links.
  const cleanedPhone = (property.contact_phone || "").replace(/\D/g, "");

  const callLink = cleanedPhone ? `tel:${cleanedPhone}` : "";

  const whatsappPhone = cleanedPhone.startsWith("0")
    ? `254${cleanedPhone.slice(1)}`
    : cleanedPhone;

  const whatsappLink = whatsappPhone
    ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
        `Hello, I found ${property.property_name}, ${property.unit_number} on VACANT RENTALS. Is it still available?`
      )}`
    : "";

  const loginUrl = `/login?redirect=${encodeURIComponent(
    `/property/${unitId}`
  )}`;

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Navigation */}
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b bg-white px-6 py-5 md:px-16">
        <Link href="/" className="text-2xl font-black text-emerald-700">
          VACANT<span className="text-gray-900"> RENTALS</span>
        </Link>

        <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
          <Link
            href="/feedback"
            className="text-gray-600 hover:text-emerald-700"
          >
            Feedback
          </Link>

          <Link
            href="/rentals"
            className="text-emerald-700 hover:text-emerald-900"
          >
            ← Back to Houses
          </Link>
        </div>
      </nav>

      <div className="mx-auto max-w-5xl px-5 py-10">
        {/* Property heading */}
        <div className="mb-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-800">
              {property.status?.toUpperCase()}
            </span>

            {verificationStatus === "verified" ? (
              <span className="rounded-full border border-green-300 bg-green-100 px-4 py-2 text-xs font-extrabold text-green-900">
                ✓ VERIFIED PROPERTY
              </span>
            ) : (
              <span className="rounded-full bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700">
                NOT VERIFIED
              </span>
            )}
          </div>

          <h1 className="mt-5 text-3xl font-black md:text-4xl">
            {property.property_name}
          </h1>

          <p className="mt-2 text-gray-500">
            {property.estate ? `${property.estate}, ` : ""}
            {property.town}, {property.county}
          </p>
        </div>

        {/* Property photos */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {images.length > 0 ? (
            <div className="grid gap-2 p-2 md:grid-cols-2">
              {images.map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt={`${property.property_name} photo ${index + 1}`}
                  className="h-64 w-full rounded-xl object-cover"
                />
              ))}
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center bg-gradient-to-br from-emerald-100 to-teal-200">
              <span className="text-8xl">🏠</span>
            </div>
          )}
        </section>

        <div className="mt-8 grid gap-7 md:grid-cols-3">
          <section className="space-y-6 md:col-span-2">
            {/* House information */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black">House Information</h2>

              <div className="mt-5 grid grid-cols-2 gap-5">
                <div>
                  <p className="text-sm text-gray-500">House Type</p>
                  <p className="mt-1 font-bold">
                    {property.property_type}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Unit Number</p>
                  <p className="mt-1 font-bold">
                    {property.unit_number}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Bedrooms</p>
                  <p className="mt-1 font-bold">
                    {property.bedrooms}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Bathrooms</p>
                  <p className="mt-1 font-bold">
                    {property.bathrooms}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black">Description</h2>

              <p className="mt-4 whitespace-pre-line leading-7 text-gray-600">
                {property.unit_description ||
                  property.building_description ||
                  "No description has been provided."}
              </p>
            </div>

            {/* Location */}
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black">Location</h2>

              <p className="mt-4 leading-7 text-gray-600">
                {property.address || "Address not provided"}
                <br />
                {property.estate ? `${property.estate}, ` : ""}
                {property.town}, {property.county}
              </p>
            </div>

            {/* Ratings and reviews */}
            <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="text-3xl">⭐</span>

                <div>
                  <h2 className="text-xl font-black">
                    Ratings & Reviews
                  </h2>

                  <p className="text-sm text-gray-500">
                    Share your experience with this property.
                  </p>
                </div>
              </div>

              <p className="mt-4 leading-7 text-gray-600">
                Read reviews from other users and help future house hunters
                make informed decisions.
              </p>

              <Link
                href={`/property/${unitId}/reviews`}
                className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-emerald-700 px-6 py-4 text-center font-bold text-white hover:bg-emerald-800"
              >
                ⭐ View Ratings & Write a Review
              </Link>

              <p className="mt-3 text-center text-xs text-gray-500">
                Registered users can submit property reviews.
              </p>
            </div>

            {/* Report listing */}
            <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black">
                Report This Listing
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-600">
                See incorrect information, suspicious activity, or a property
                that may not exist? Let us know so our team can review it.
              </p>

              {reportNotice && (
                <p className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-800">
                  {reportNotice}
                </p>
              )}

              {reportError && (
                <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">
                  {reportError}
                </p>
              )}

              {!isLoggedIn ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm leading-6 text-gray-700">
                    You need to log in to report a property listing.
                    This helps us protect the platform from false reports.
                  </p>

                  <Link
                    href={loginUrl}
                    className="mt-4 block rounded-lg bg-emerald-700 px-5 py-3 text-center font-bold text-white hover:bg-emerald-800"
                  >
                    Log In to Report This Listing
                  </Link>
                </div>
              ) : (
                <form
                  onSubmit={submitReport}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-sm font-bold">
                      Reason for reporting
                    </label>

                    <select
                      value={reportCategory}
                      onChange={(e) =>
                        setReportCategory(e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white p-3"
                    >
                      <option value="fake_listing">
                        Fake or non-existent listing
                      </option>

                      <option value="incorrect_information">
                        Incorrect property information
                      </option>

                      <option value="wrong_photos">
                        Misleading or incorrect photos
                      </option>

                      <option value="unavailable_property">
                        Property is not available
                      </option>

                      <option value="suspected_scam">
                        Suspected scam or fraud
                      </option>

                      <option value="other">
                        Other concern
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold">
                      Explain the problem
                    </label>

                    <textarea
                      value={reportDescription}
                      onChange={(e) =>
                        setReportDescription(e.target.value)
                      }
                      required
                      minLength={5}
                      maxLength={2000}
                      rows={4}
                      placeholder="Please explain what you noticed..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-3"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="w-full rounded-lg bg-red-700 px-5 py-3 font-bold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {reportSubmitting
                      ? "Submitting Report..."
                      : "Submit Report"}
                  </button>
                </form>
              )}

              <p className="mt-3 text-xs text-gray-500">
                Reports are reviewed by the VACANT RENTALS administration team.
              </p>
            </div>
          </section>

          {/* Rent, deposit and landlord contact */}
          <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-gray-500">
              Monthly Rent
            </p>

            <p className="mt-2 text-3xl font-black text-emerald-700">
              KSh{" "}
              {Math.round(
                Number(property.monthly_rent)
              ).toLocaleString()}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Per month
            </p>

            <hr className="my-6" />

            <h2 className="font-black">Deposit Information</h2>

            {property.deposit_required ? (
              <p className="mt-3 text-gray-700">
                Deposit:{" "}
                <strong>
                  KSh{" "}
                  {Math.round(
                    Number(property.deposit_amount || 0)
                  ).toLocaleString()}
                </strong>
              </p>
            ) : (
              <p className="mt-3 font-semibold text-emerald-700">
                No deposit required
              </p>
            )}

            <hr className="my-6" />

            <h2 className="font-black">Contact for Enquiries</h2>

            {!isLoggedIn ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="text-center text-3xl">
                  🔒
                </div>

                <p className="mt-3 text-center text-sm font-semibold leading-6 text-gray-700">
                  Interested in this house?
                </p>

                <p className="mt-2 text-center text-sm leading-6 text-gray-600">
                  Log in or create an account to view the landlord's
                  contact details and make enquiries.
                </p>

                <Link
                  href={loginUrl}
                  className="mt-4 block rounded-xl bg-emerald-700 px-5 py-4 text-center font-bold text-white hover:bg-emerald-800"
                >
                  Log In to View Contact
                </Link>

                <p className="mt-3 text-center text-xs text-gray-500">
                  New to VACANT RENTALS? You can create an account.
                </p>
              </div>
            ) : cleanedPhone ? (
              <div className="mt-4 space-y-3">
                <a
                  href={callLink}
                  className="block rounded-xl bg-emerald-700 px-5 py-4 text-center font-bold text-white hover:bg-emerald-800"
                >
                  📞 Call for Enquiries
                </a>

                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl bg-green-600 px-5 py-4 text-center font-bold text-white hover:bg-green-700"
                >
                  WhatsApp for Enquiries
                </a>
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500">
                No enquiry contact number has been added for this unit yet.
              </p>
            )}

            <Link
              href="/rentals"
              className="mt-5 block rounded-xl border border-emerald-700 px-5 py-3 text-center font-bold text-emerald-700 hover:bg-emerald-50"
            >
              Browse More Houses
            </Link>
          </aside>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-10 bg-gray-950 px-6 py-8 text-center text-white">
        <h2 className="font-black text-emerald-400">
          VACANT RENTALS
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          Find Your Next Home, Without the Hassle.
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-6 text-sm">
          <Link
            href="/"
            className="text-gray-400 hover:text-white"
          >
            Home
          </Link>

          <Link
            href="/rentals"
            className="text-gray-400 hover:text-white"
          >
            Find a House
          </Link>

          <Link
            href="/feedback"
            className="text-gray-400 hover:text-white"
          >
            Send Feedback
          </Link>
        </div>

        <p className="mt-6 text-xs text-gray-500">
          © 2026 VACANT RENTALS. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
