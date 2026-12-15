
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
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

export default function PropertyDetailsContent() {
  const params = useParams();
  const router = useRouter();
  const unitId = params.unitId as string;

  const [property, setProperty] = useState<RentalDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [verificationStatus, setVerificationStatus] = useState("unverified");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportCategory, setReportCategory] = useState("fake_listing");
  const [reportDescription, setReportDescription] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportNotice, setReportNotice] = useState("");
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProperty() {
      try {
        setLoading(true);
        setError("");

        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw new Error(sessionError.message);

        if (active) setIsLoggedIn(!!sessionData.session);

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
            setActiveImage(0);
          }
        } else if (active) {
          setImages([]);
        }
      } catch (err) {
        console.error("PROPERTY DETAILS ERROR:", err);

        if (active) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (unitId) loadProperty();

    return () => {
      active = false;
    };
  }, [unitId]);

  async function submitReport(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setReportError("");
    setReportNotice("");

    if (!property) return;

    if (reportDescription.trim().length < 5) {
      setReportError("Please explain the problem in at least 5 characters.");
      return;
    }

    setReportSubmitting(true);

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw new Error(sessionError.message);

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

      if (insertError) throw insertError;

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

  function showPreviousImage() {
    setActiveImage((current) =>
      current === 0 ? images.length - 1 : current - 1
    );
  }

  function showNextImage() {
    setActiveImage((current) =>
      current === images.length - 1 ? 0 : current + 1
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F6F8F5] px-5">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700" />
          <p className="mt-5 text-sm font-semibold text-slate-600">
            Preparing your property details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !property) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F6F8F5] px-5 py-20">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-3xl text-emerald-800">
            ⌂
          </div>
          <h1 className="mt-5 text-2xl font-black text-slate-950">
            House details unavailable
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error || "This house could not be found."}
          </p>
          <Link
            href="/rentals"
            className="mt-7 inline-flex rounded-xl bg-emerald-800 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-900"
          >
            Back to available houses
          </Link>
        </div>
      </main>
    );
  }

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

  const formattedRent = Math.round(
    Number(property.monthly_rent)
  ).toLocaleString("en-KE");

  const formattedDeposit = Math.round(
    Number(property.deposit_amount || 0)
  ).toLocaleString("en-KE");

  const locationText = [
    property.estate,
    property.town,
    property.county,
  ]
    .filter(Boolean)
    .join(", ");

  const propertyDescription =
    property.unit_description ||
    property.building_description ||
    "The landlord has not provided a description for this property yet.";

  return (
    <main className="min-h-screen bg-[#F6F8F5] text-slate-900">
      {/* Navigation */}
      <nav className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102D23] text-xl font-black text-white shadow-lg shadow-emerald-950/15">
              V
            </span>
            <span className="text-lg font-black tracking-tight text-slate-950 sm:text-xl">
              VACANT<span className="text-emerald-700"> RENTALS</span>
            </span>
          </Link>

          <div className="flex items-center gap-3 text-sm font-bold sm:gap-6">
            <Link
              href="/feedback"
              className="hidden text-slate-600 transition hover:text-emerald-700 sm:block"
            >
              Feedback
            </Link>
            <Link
              href="/rentals"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <span aria-hidden="true">← </span>
              <span className="hidden sm:inline">Back to Houses</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
          <Link href="/" className="transition hover:text-emerald-700">
            Home
          </Link>
          <span>/</span>
          <Link href="/rentals" className="transition hover:text-emerald-700">
            Find a House
          </Link>
          <span>/</span>
          <span className="max-w-[180px] truncate text-slate-800">
            {property.property_name}
          </span>
        </div>

        {/* Property heading */}
        <section className="mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-900">
                {property.status || "Availability not specified"}
              </span>

              {verificationStatus === "verified" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-green-800">
                  <span>✓</span> Verified property
                </span>
              ) : (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-600">
                  Not verified
                </span>
              )}
            </div>

            <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
              {property.property_name}
            </h1>

            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-600 sm:text-base">
              <span className="text-lg text-emerald-700">⌖</span>
              {locationText || "Location not provided"}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-white px-5 py-4 shadow-sm lg:min-w-[220px]">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Monthly rent
            </p>
            <p className="mt-1 text-2xl font-black tracking-tight text-emerald-800 sm:text-3xl">
              KSh {formattedRent}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Per month
            </p>
          </div>
        </section>

        {/* Photo gallery */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-sm sm:p-3">
          {images.length > 0 ? (
            <div>
              <div className="group relative overflow-hidden rounded-2xl bg-slate-100">
                <img
                  src={images[activeImage]}
                  alt={`${property.property_name} property photo ${activeImage + 1}`}
                  className="h-[260px] w-full object-cover sm:h-[420px] lg:h-[540px]"
                />

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={showPreviousImage}
                      aria-label="Previous property photo"
                      className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-2xl text-white shadow-lg backdrop-blur transition hover:bg-black/70 sm:left-5 sm:h-12 sm:w-12"
                    >
                      ‹
                    </button>

                    <button
                      type="button"
                      onClick={showNextImage}
                      aria-label="Next property photo"
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-2xl text-white shadow-lg backdrop-blur transition hover:bg-black/70 sm:right-5 sm:h-12 sm:w-12"
                    >
                      ›
                    </button>

                    <div className="absolute bottom-4 right-4 rounded-full border border-white/20 bg-black/60 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md">
                      {activeImage + 1} / {images.length} photos
                    </div>
                  </>
                )}

                <div className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-black/50 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md">
                  {property.property_type}
                </div>
              </div>

              {images.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`View property photo ${index + 1}`}
                      aria-pressed={activeImage === index}
                      className={`relative h-[68px] w-[88px] shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-[82px] sm:w-[112px] ${
                        activeImage === index
                          ? "border-emerald-700 opacity-100"
                          : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={image}
                        alt={`Property thumbnail ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-[260px] flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 via-slate-100 to-lime-100 sm:h-[420px]">
              <span className="text-7xl text-emerald-800">⌂</span>
              <p className="mt-4 text-sm font-black tracking-widest text-emerald-900">
                VACANT RENTALS
              </p>
              <p className="mt-2 px-4 text-center text-xs font-medium text-slate-500">
                Photos have not been added for this property.
              </p>
            </div>
          )}
        </section>

        {/* Main content and contact panel */}
        <div className="mt-8 grid items-start gap-7 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            {/* Property highlights */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                    Property overview
                  </p>
                  <h2 className="mt-1 text-xl font-black text-slate-950 sm:text-2xl">
                    House details
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  {property.property_type}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    icon: "🛏",
                    label: "Bedrooms",
                    value: property.bedrooms,
                  },
                  {
                    icon: "🚿",
                    label: "Bathrooms",
                    value: property.bathrooms,
                  },
                  {
                    icon: "⌂",
                    label: "House type",
                    value: property.property_type,
                  },
                  {
                    icon: "▣",
                    label: "Unit number",
                    value: property.unit_number,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-4 transition hover:border-emerald-100 hover:bg-emerald-50/50"
                  >
                    <span className="text-2xl">{item.icon}</span>
                    <p className="mt-3 text-[10px] font-black uppercase tracking-wider text-slate-500">
                      {item.label}
                    </p>
                    <p className="mt-1 break-words text-sm font-extrabold text-slate-900">
                      {item.value ?? "Not specified"}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Property description */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                Get to know this home
              </p>
              <h2 className="mt-1 text-xl font-black text-slate-950">
                About this property
              </h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">
                {propertyDescription}
              </p>
            </section>

            {/* Separate review and report buttons */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                Community & safety
              </p>
              <h2 className="mt-1 text-xl font-black text-slate-950">
                Help others make informed decisions
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Share your experience or let us know if something about this
                listing does not look right.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <Link
                  href={`/property/${unitId}/reviews`}
                  className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-[#102D23] px-5 py-4 text-center text-sm font-black text-white shadow-sm transition hover:bg-emerald-900"
                >
                  <span>⭐</span>
                  Ratings & Reviews
                  <span aria-hidden="true">→</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setShowReportForm((current) => !current);
                    setReportError("");
                    setReportNotice("");
                  }}
                  aria-expanded={showReportForm}
                  className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-black text-red-700 transition hover:border-red-300 hover:bg-red-100"
                >
                  <span>⚑</span>
                  {showReportForm ? "Close Report Form" : "Report this Listing"}
                  <span aria-hidden="true">
                    {showReportForm ? "−" : "+"}
                  </span>
                </button>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                Reviews help future tenants. Reports help us identify
                suspicious or inaccurate listings.
              </p>
            </section>

            {/* Expandable report form */}
            {showReportForm && (
              <section className="rounded-3xl border border-red-100 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-xl">
                    ⚑
                  </span>
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-red-700">
                      Help keep VACANT RENTALS safe
                    </p>
                    <h2 className="mt-1 text-xl font-black text-slate-950">
                      Report this listing
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      Tell us if you notice incorrect information,
                      suspicious activity, misleading photos or a property
                      that may not exist.
                    </p>
                  </div>
                </div>

                {reportNotice && (
                  <p className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold leading-6 text-green-800">
                    ✓ {reportNotice}
                  </p>
                )}

                {reportError && (
                  <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold leading-6 text-red-800">
                    {reportError}
                  </p>
                )}

                {!isLoggedIn ? (
                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                    <p className="text-sm leading-6 text-slate-700">
                      You need to log in to report a property listing. This
                      helps us protect the platform from false reports.
                    </p>
                    <Link
                      href={loginUrl}
                      className="mt-4 block rounded-xl bg-emerald-800 px-5 py-3.5 text-center text-sm font-bold text-white transition hover:bg-emerald-900"
                    >
                      Log In to Report This Listing
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={submitReport} className="mt-5 space-y-4">
                    <div>
                      <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Reason for reporting
                      </label>
                      <select
                        value={reportCategory}
                        onChange={(e) => setReportCategory(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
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
                        <option value="other">Other concern</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Explain the problem
                      </label>
                      <textarea
                        value={reportDescription}
                        onChange={(e) => setReportDescription(e.target.value)}
                        required
                        minLength={5}
                        maxLength={2000}
                        rows={4}
                        placeholder="Please explain what you noticed..."
                        className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={reportSubmitting}
                      className="w-full rounded-xl bg-red-700 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {reportSubmitting
                        ? "Submitting Report..."
                        : "Submit Report"}
                    </button>

                    <p className="text-xs leading-5 text-slate-500">
                      Reports are reviewed by the VACANT RENTALS
                      administration team.
                    </p>
                  </form>
                )}
              </section>
            )}

            {/* Location */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <p className="text-xs font-black uppercase tracking-widest text-emerald-700">
                Neighbourhood
              </p>
              <h2 className="mt-1 text-xl font-black text-slate-950">
                Property location
              </h2>

              <div className="mt-5 flex gap-4 rounded-2xl bg-emerald-50 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-xl text-emerald-800 shadow-sm">
                  ⌖
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">
                    {property.address || "Address not provided"}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {locationText || "Location not provided"}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                For your safety, confirm the exact location with the landlord
                before making any payment.
              </p>
            </section>
          </div>

          {/* Rent and contact panel */}
          <aside className="h-fit lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.07)]">
              <div className="relative overflow-hidden bg-gradient-to-br from-[#102D23] via-[#075C46] to-[#087F5B] p-6 text-white sm:p-7">
                <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full border border-white/10" />
                <div className="absolute -right-5 -top-5 h-28 w-28 rounded-full border border-white/10" />

                <div className="relative">
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">
                    Monthly rental price
                  </p>
                  <p className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                    KSh {formattedRent}
                  </p>
                  <p className="mt-1 text-xs text-emerald-100">
                    Per month
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <h2 className="text-lg font-black text-slate-950">
                  Deposit information
                </h2>

                {property.deposit_required ? (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                    <span className="text-sm font-medium text-slate-600">
                      Required deposit
                    </span>
                    <span className="text-sm font-black text-slate-950">
                      KSh {formattedDeposit}
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
                    ✓ No deposit required
                  </div>
                )}

                <div className="my-6 border-t border-slate-100" />

                <h2 className="text-lg font-black text-slate-950">
                  Interested in this house?
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Contact the landlord to confirm availability, arrange a
                  viewing and ask any questions.
                </p>

                {!isLoggedIn ? (
                  <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                    <div className="text-center text-3xl">🔒</div>
                    <p className="mt-3 text-center text-sm font-bold text-slate-900">
                      Sign in to contact the landlord
                    </p>
                    <p className="mt-2 text-center text-xs leading-5 text-slate-600">
                      Log in or create an account to view the landlord&apos;s
                      contact details and make enquiries.
                    </p>
                    <Link
                      href={loginUrl}
                      className="mt-4 block rounded-xl bg-emerald-800 px-5 py-4 text-center text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"
                    >
                      Log In to View Contact
                    </Link>
                    <p className="mt-3 text-center text-[11px] text-slate-500">
                      New to VACANT RENTALS? You can create an account.
                    </p>
                  </div>
                ) : cleanedPhone ? (
                  <div className="mt-5 space-y-3">
                    <a
                      href={callLink}
                      className="flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-4 text-sm font-bold text-white shadow-md shadow-emerald-800/15 transition hover:bg-emerald-900"
                    >
                      <span>☎</span> Call for Enquiries
                    </a>
                    <a
                      href={whatsappLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-4 text-sm font-bold text-white transition hover:bg-green-700"
                    >
                      <span>◉</span> WhatsApp the Landlord
                    </a>
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                    No enquiry contact number has been added for this unit yet.
                  </div>
                )}

                <div className="my-6 border-t border-slate-100" />

                <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                  <span className="text-xl">🛡️</span>
                  <p className="text-xs leading-5 text-slate-600">
                    Always view a property in person and confirm the landlord
                    or agent&apos;s details before paying a deposit or rent.
                  </p>
                </div>

                <Link
                  href="/rentals"
                  className="mt-5 block rounded-xl border border-emerald-700 px-5 py-3.5 text-center text-sm font-bold text-emerald-800 transition hover:bg-emerald-50"
                >
                  Browse More Houses
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 bg-[#102D23] px-6 py-10 text-center text-white">
        <Link href="/" className="text-lg font-black text-white">
          VACANT<span className="text-lime-300"> RENTALS</span>
        </Link>
        <p className="mt-2 text-sm text-emerald-100/70">
          Find Your Next Home, Without the Hassle.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-6 text-sm">
          <Link href="/" className="text-emerald-100/70 transition hover:text-white">
            Home
          </Link>
          <Link href="/rentals" className="text-emerald-100/70 transition hover:text-white">
            Find a House
          </Link>
          <Link href="/feedback" className="text-emerald-100/70 transition hover:text-white">
            Send Feedback
          </Link>
        </div>
        <p className="mt-6 text-xs text-emerald-100/50">
          © 2026 VACANT RENTALS. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
