
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Property = {
  id: string;
  title: string;
  county: string;
  town: string;
  estate: string | null;
  address: string | null;
  created_at: string;
  verification_status: string;
};

type Unit = {
  id: string;
  property_id: string;
  property_type: string;
  monthly_rent: number;
  status: string;
};

type Verification = {
  id: string;
  status: string;
  admin_note: string | null;
};

type PropertyVerificationRow = Verification & {
  property_id: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const [properties, setProperties] = useState<Property[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [landlordVerification, setLandlordVerification] =
    useState<Verification | null>(null);
  const [propertyVerifications, setPropertyVerifications] =
    useState<Record<string, Verification>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [landlordNotes, setLandlordNotes] = useState("");
  const [propertyNotes, setPropertyNotes] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState("");
  const [deletingPropertyId, setDeletingPropertyId] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.push("/login");
          return;
        }

        setUserEmail(user.email || "");

        const savedName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "Landlord";

        setFullName(savedName);
        setPhone(user.user_metadata?.phone || "");

        const { data: propertyData, error: propertyError } =
          await supabase
            .from("properties")
            .select(
              "id, title, county, town, estate, address, created_at, verification_status"
            )
            .eq("landlord_id", user.id)
            .order("created_at", { ascending: false });

        if (propertyError) throw propertyError;

        const { data: unitData, error: unitError } = await supabase
          .from("property_units")
          .select("id, property_id, property_type, monthly_rent, status")
          .eq("landlord_id", user.id);

        if (unitError) throw unitError;

        const { data: landlordData, error: landlordError } = await supabase
          .from("landlord_verifications")
          .select("id, status, admin_note")
          .eq("landlord_id", user.id)
          .maybeSingle();

        if (landlordError) throw landlordError;

        const { data: verificationData, error: verificationError } =
          await supabase
            .from("property_verifications")
            .select("id, property_id, status, admin_note")
            .eq("landlord_id", user.id);

        if (verificationError) throw verificationError;

        const verificationMap: Record<string, Verification> = {};

        (verificationData as PropertyVerificationRow[] | null || []).forEach(
          (item) => {
            verificationMap[item.property_id] = {
              id: item.id,
              status: item.status,
              admin_note: item.admin_note
            };
          }
        );

        setProperties((propertyData || []) as Property[]);
        setUnits((unitData || []) as Unit[]);
        setLandlordVerification(landlordData);
        setPropertyVerifications(verificationMap);
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong loading your dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  async function logout() {
    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError("Could not log out: " + logoutError.message);
      return;
    }

    router.push("/login");
    router.refresh();
  }

  async function submitLandlordVerification(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!fullName.trim() || !phone.trim()) {
      setError("Please enter your full name and phone number.");
      return;
    }

    setSubmitting("landlord");

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;

    if (!user) {
      setSubmitting("");
      router.push("/login");
      return;
    }

    const { data: existing, error: existingError } = await supabase
      .from("landlord_verifications")
      .select("id, status")
      .eq("landlord_id", user.id)
      .maybeSingle();

    if (existingError) {
      setSubmitting("");
      setError(existingError.message);
      return;
    }

    let result;

    if (existing) {
      if (existing.status === "verified" || existing.status === "pending") {
        setSubmitting("");
        setError("You already have a pending or approved verification.");
        return;
      }

      result = await supabase
        .from("landlord_verifications")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          notes: landlordNotes.trim(),
          status: "pending",
          admin_note: null,
          updated_at: new Date().toISOString()
        })
        .eq("id", existing.id);
    } else {
      result = await supabase
        .from("landlord_verifications")
        .insert({
          landlord_id: user.id,
          full_name: fullName.trim(),
          phone: phone.trim(),
          notes: landlordNotes.trim(),
          status: "pending"
        });
    }

    setSubmitting("");

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setLandlordVerification({
      id: existing?.id || "",
      status: "pending",
      admin_note: null
    });

    setNotice("Your landlord verification request has been submitted.");
    setLandlordNotes("");
  }

  async function submitPropertyVerification(propertyId: string) {
    setError("");
    setNotice("");
    setSubmitting(propertyId);

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;

    if (!user) {
      setSubmitting("");
      router.push("/login");
      return;
    }

    const existing = propertyVerifications[propertyId];

    if (existing?.status === "pending" || existing?.status === "verified") {
      setSubmitting("");
      setError("This property already has a pending or approved request.");
      return;
    }

    const notes = propertyNotes[propertyId] || "";

    let result;

    if (existing?.id) {
      result = await supabase
        .from("property_verifications")
        .update({
          notes,
          status: "pending",
          admin_note: null,
          updated_at: new Date().toISOString()
        })
        .eq("id", existing.id);
    } else {
      result = await supabase
        .from("property_verifications")
        .insert({
          property_id: propertyId,
          landlord_id: user.id,
          notes,
          status: "pending"
        });
    }

    setSubmitting("");

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setPropertyVerifications((previous) => ({
      ...previous,
      [propertyId]: {
        id: existing?.id || "",
        status: "pending",
        admin_note: null
      }
    }));

    setNotice("Property verification request submitted.");
  }

  async function deleteProperty(property: Property) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${property.title}"?\n\nThis will permanently delete the building, its units, verification records, reports and reviews. This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");
    setDeletingPropertyId(property.id);

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in again.");
      }

      const { data: imageRows, error: imageError } = await supabase
        .from("property_images")
        .select("storage_path")
        .eq("property_id", property.id)
        .eq("landlord_id", user.id);

      if (imageError) {
        throw new Error(
          "Could not retrieve property photos: " + imageError.message
        );
      }

      const imagePaths = (imageRows || [])
        .map((image) => image.storage_path)
        .filter((path): path is string => Boolean(path));

      const { data: deletedProperty, error: deleteError } = await supabase
        .from("properties")
        .delete()
        .eq("id", property.id)
        .eq("landlord_id", user.id)
        .select("id")
        .maybeSingle();

      if (deleteError) {
        throw new Error("Property deletion failed: " + deleteError.message);
      }

      if (!deletedProperty) {
        throw new Error(
          "Property was not deleted. Check that you own this property."
        );
      }

      let storageWarning = "";

      if (imagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("property-photos")
          .remove(imagePaths);

        if (storageError) {
          storageWarning =
            " The building was deleted, but some photos could not be removed from storage. Please check the property-photos bucket.";
          console.error("Photo cleanup error:", storageError);
        }
      }

      setProperties((previous) =>
        previous.filter((item) => item.id !== property.id)
      );

      setUnits((previous) =>
        previous.filter((unit) => unit.property_id !== property.id)
      );

      setPropertyVerifications((previous) => {
        const updated = { ...previous };
        delete updated[property.id];
        return updated;
      });

      setNotice(
        `"${property.title}" was deleted successfully.${storageWarning}`
      );
    } catch (err) {
      console.error("Property deletion error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong deleting the property."
      );
    } finally {
      setDeletingPropertyId("");
    }
  }

  const totalUnits = units.length;

  const vacantUnits = units.filter(
    (unit) => unit.status === "available"
  ).length;

  const occupiedUnits = units.filter(
    (unit) => unit.status === "occupied"
  ).length;

  const bookedUnits = units.filter(
    (unit) => unit.status === "booked"
  ).length;

  function propertyUnits(propertyId: string) {
    return units.filter((unit) => unit.property_id === propertyId);
  }

  function statusStyle(status?: string) {
    if (status === "verified") return "bg-green-100 text-green-800";
    if (status === "pending") return "bg-amber-100 text-amber-800";
    if (status === "rejected") return "bg-red-100 text-red-800";
    return "bg-slate-100 text-slate-700";
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <nav className="flex flex-wrap items-center justify-between gap-4 bg-emerald-900 px-6 py-5 text-white">
        <Link href="/" className="text-xl font-extrabold">
          VACANT RENTALS
        </Link>

        <div className="flex flex-wrap items-center gap-4">
          <Link href="/" className="text-sm hover:text-emerald-200">
            Home
          </Link>

          <Link href="/profile" className="text-sm hover:text-emerald-200">
            Edit Profile
          </Link>

          <button
            onClick={logout}
            className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-100"
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-800">
              LANDLORD DASHBOARD
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-slate-950">
              Welcome, {fullName || "Landlord"}
            </h1>

            <p className="mt-2 text-slate-600">{userEmail}</p>
          </div>

          <Link
            href="/profile"
            className="rounded-lg border border-emerald-800 px-5 py-3 font-bold text-emerald-900 hover:bg-emerald-50"
          >
            Edit My Profile
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
            {notice}
          </div>
        )}

        {loading ? (
          <p className="text-slate-700">Loading your dashboard...</p>
        ) : (
          <>
            <section className="mb-8 rounded-xl border border-emerald-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-950">
                    Landlord Verification
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Verify your identity and build trust with house hunters.
                  </p>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-bold ${statusStyle(
                    landlordVerification?.status
                  )}`}
                >
                  {landlordVerification?.status
                    ? landlordVerification.status.toUpperCase()
                    : "NOT SUBMITTED"}
                </span>
              </div>

              {landlordVerification?.admin_note && (
                <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  Administrator note: {landlordVerification.admin_note}
                </p>
              )}

              {!landlordVerification ||
              landlordVerification.status === "rejected" ? (
                <form
                  onSubmit={submitLandlordVerification}
                  className="mt-5 grid gap-4 md:grid-cols-2"
                >
                  <div>
                    <label className="mb-1 block text-sm font-bold text-slate-800">
                      Full name
                    </label>
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                      placeholder="Your full name"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-bold text-slate-800">
                      Phone number
                    </label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                      placeholder="07XXXXXXXX"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-1 block text-sm font-bold text-slate-800">
                      Additional information (optional)
                    </label>
                    <textarea
                      value={landlordNotes}
                      onChange={(e) => setLandlordNotes(e.target.value)}
                      rows={3}
                      maxLength={1000}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                      placeholder="Tell us how you manage your rental properties."
                    />
                  </div>

                  <button
                    disabled={submitting === "landlord"}
                    className="rounded-lg bg-emerald-800 px-5 py-3 font-bold text-white hover:bg-emerald-950 disabled:opacity-50 md:col-span-2"
                  >
                    {submitting === "landlord"
                      ? "Submitting..."
                      : "Submit Landlord Verification"}
                  </button>
                </form>
              ) : (
                <p className="mt-4 text-sm text-slate-600">
                  {landlordVerification.status === "verified"
                    ? "Your landlord account has been verified."
                    : "Your verification request is awaiting administrator review."}
                </p>
              )}
            </section>

            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="font-medium text-slate-600">Buildings</p>
                <p className="mt-2 text-3xl font-extrabold text-slate-950">
                  {properties.length}
                </p>
              </div>

              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="font-medium text-slate-600">Total Units</p>
                <p className="mt-2 text-3xl font-extrabold text-slate-950">
                  {totalUnits}
                </p>
              </div>

              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="font-medium text-slate-600">Vacant Units</p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-700">
                  {vacantUnits}
                </p>
              </div>

              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="font-medium text-slate-600">Occupied / Booked</p>
                <p className="mt-2 text-3xl font-extrabold text-amber-600">
                  {occupiedUnits + bookedUnits}
                </p>
              </div>
            </div>

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-slate-950">
                My Buildings
              </h2>

              <Link
                href="/add-property"
                className="rounded-lg bg-emerald-800 px-5 py-3 font-bold text-white hover:bg-emerald-950"
              >
                + Add Building
              </Link>
            </div>

            {properties.length === 0 ? (
              <div className="rounded-xl bg-white p-10 text-center shadow-sm">
                <h3 className="text-xl font-bold text-slate-950">
                  No buildings yet
                </h3>
                <p className="mt-2 text-slate-600">
                  Add your first rental building to get started.
                </p>
                <Link
                  href="/add-property"
                  className="mt-5 inline-block rounded-lg bg-emerald-800 px-6 py-3 font-bold text-white"
                >
                  Add Your First Building
                </Link>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {properties.map((property) => {
                  const buildingUnits = propertyUnits(property.id);

                  const vacant = buildingUnits.filter(
                    (unit) => unit.status === "available"
                  ).length;

                  const occupied = buildingUnits.filter(
                    (unit) => unit.status === "occupied"
                  ).length;

                  const booked = buildingUnits.filter(
                    (unit) => unit.status === "booked"
                  ).length;

                  const verification = propertyVerifications[property.id];
                  const isDeleting = deletingPropertyId === property.id;

                  return (
                    <div
                      key={property.id}
                      className="rounded-xl bg-white p-6 shadow-sm"
                    >
                      <div className="mb-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-xl font-bold text-slate-950">
                            {property.title}
                          </h3>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                              property.verification_status
                            )}`}
                          >
                            {property.verification_status?.toUpperCase() ||
                              "UNVERIFIED"}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-slate-600">
                          {property.estate ? `${property.estate}, ` : ""}
                          {property.town}, {property.county}
                        </p>

                        {property.address && (
                          <p className="mt-1 text-sm text-slate-500">
                            {property.address}
                          </p>
                        )}
                      </div>

                      {verification?.admin_note && (
                        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                          Verification note: {verification.admin_note}
                        </p>
                      )}

                      <div className="mb-5 grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-slate-50 p-3">
                          <p className="text-sm text-slate-600">Total Units</p>
                          <p className="text-2xl font-bold text-slate-950">
                            {buildingUnits.length}
                          </p>
                        </div>

                        <div className="rounded-lg bg-emerald-50 p-3">
                          <p className="text-sm text-emerald-800">Vacant</p>
                          <p className="text-2xl font-bold text-emerald-800">
                            {vacant}
                          </p>
                        </div>

                        <div className="rounded-lg bg-slate-50 p-3">
                          <p className="text-sm text-slate-600">Occupied</p>
                          <p className="text-2xl font-bold text-slate-950">
                            {occupied}
                          </p>
                        </div>

                        <div className="rounded-lg bg-amber-50 p-3">
                          <p className="text-sm text-amber-800">Booked</p>
                          <p className="text-2xl font-bold text-amber-800">
                            {booked}
                          </p>
                        </div>
                      </div>

                      <p className="mb-2 text-sm font-bold text-slate-700">
                        Unit Types
                      </p>

                      <div className="mb-5 flex flex-wrap gap-2">
                        {propertyTypesFor(buildingUnits).map(
                          ([type, count]) => (
                            <span
                              key={type}
                              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                            >
                              {type}: {count}
                            </span>
                          )
                        )}

                        {buildingUnits.length === 0 && (
                          <span className="text-sm text-slate-500">
                            No units added yet
                          </span>
                        )}
                      </div>

                      {property.verification_status !== "verified" &&
                        verification?.status !== "pending" && (
                          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
                            <label className="mb-2 block text-sm font-bold text-blue-950">
                              Verification details (optional)
                            </label>

                            <textarea
                              rows={2}
                              value={propertyNotes[property.id] || ""}
                              onChange={(e) =>
                                setPropertyNotes((previous) => ({
                                  ...previous,
                                  [property.id]: e.target.value
                                }))
                              }
                              className="w-full rounded-lg border border-blue-200 bg-white p-3 text-sm text-slate-900"
                              placeholder="Any additional information about this building..."
                            />

                            <button
                              type="button"
                              disabled={submitting === property.id}
                              onClick={() =>
                                submitPropertyVerification(property.id)
                              }
                              className="mt-3 w-full rounded-lg bg-blue-800 px-4 py-3 font-bold text-white hover:bg-blue-950 disabled:opacity-50"
                            >
                              {submitting === property.id
                                ? "Submitting..."
                                : "Request Property Verification"}
                            </button>
                          </div>
                        )}

                      {verification?.status === "pending" && (
                        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                          Property verification is awaiting review.
                        </p>
                      )}

                      {property.verification_status === "verified" && (
                        <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm font-bold text-green-800">
                          ✓ This property is verified.
                        </p>
                      )}

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Link
                          href={`/manage-units/${property.id}`}
                          className="rounded-lg bg-emerald-800 px-4 py-3 text-center font-bold text-white hover:bg-emerald-950"
                        >
                          Manage Units
                        </Link>

                        {/* Corrected Edit Property link */}
                        <Link
                          href={`/add-property/${property.id}`}
                          className="rounded-lg bg-blue-600 px-4 py-3 text-center font-bold text-white hover:bg-blue-700"
                        >
                          Edit Property
                        </Link>

                        <button
                          type="button"
                          disabled={Boolean(deletingPropertyId)}
                          onClick={() => deleteProperty(property)}
                          className="rounded-lg border border-red-300 px-4 py-3 font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
                        >
                          {isDeleting ? "Deleting Property..." : "Delete Property"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function propertyTypesFor(units: Unit[]): [string, number][] {
  const counts: Record<string, number> = {};

  units.forEach((unit) => {
    counts[unit.property_type] = (counts[unit.property_type] || 0) + 1;
  });

  return Object.entries(counts);
}
