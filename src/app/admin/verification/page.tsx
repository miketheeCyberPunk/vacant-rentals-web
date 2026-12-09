
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type LandlordVerification = {
  id: string;
  landlord_id: string;
  full_name: string;
  phone: string;
  notes: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
};

type PropertyVerification = {
  id: string;
  property_id: string;
  landlord_id: string;
  notes: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
};

type PropertyReport = {
  id: string;
  property_id: string;
  unit_id: string | null;
  reporter_id: string;
  category: string;
  description: string;
  status: string;
  admin_note: string | null;
  created_at: string;
};

export default function VerificationAdminPage() {
  const router = useRouter();

  const [landlords, setLandlords] = useState<LandlordVerification[]>([]);
  const [properties, setProperties] = useState<PropertyVerification[]>([]);
  const [reports, setReports] = useState<PropertyReport[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    async function loadAdminData() {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const { data: isAdmin, error: adminError } = await supabase.rpc(
        "is_vacant_rentals_admin"
      );

      if (adminError || !isAdmin) {
        setError("You do not have administrator access.");
        setLoading(false);
        return;
      }

      const [landlordResult, propertyResult, reportResult] =
        await Promise.all([
          supabase
            .from("landlord_verifications")
            .select("*")
            .order("created_at", { ascending: false }),

          supabase
            .from("property_verifications")
            .select("*")
            .order("created_at", { ascending: false }),

          supabase
            .from("property_reports")
            .select("*")
            .order("created_at", { ascending: false })
        ]);

      if (landlordResult.error || propertyResult.error || reportResult.error) {
        setError(
          landlordResult.error?.message ||
          propertyResult.error?.message ||
          reportResult.error?.message ||
          "Could not load moderation records."
        );
      } else {
        setLandlords(landlordResult.data || []);
        setProperties(propertyResult.data || []);
        setReports(reportResult.data || []);
      }

      setLoading(false);
    }

    loadAdminData();
  }, [router]);

  async function updateLandlord(
    item: LandlordVerification,
    status: "verified" | "rejected"
  ) {
    setWorking(item.id);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("landlord_verifications")
      .update({
        status,
        admin_note: notes[item.id] || null,
        updated_at: new Date().toISOString()
      })
      .eq("id", item.id);

    setWorking("");

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setLandlords((previous) =>
      previous.map((record) =>
        record.id === item.id
          ? { ...record, status, admin_note: notes[item.id] || null }
          : record
      )
    );

    setNotice(`Landlord verification ${status}.`);
  }

  async function updateProperty(
    item: PropertyVerification,
    status: "verified" | "rejected"
  ) {
    setWorking(item.id);
    setError("");
    setNotice("");

    const { error: requestError } = await supabase
      .from("property_verifications")
      .update({
        status,
        admin_note: notes[item.id] || null,
        updated_at: new Date().toISOString()
      })
      .eq("id", item.id);

    if (requestError) {
      setWorking("");
      setError(requestError.message);
      return;
    }

    const { error: propertyError } = await supabase
      .from("properties")
      .update({ verification_status: status })
      .eq("id", item.property_id);

    setWorking("");

    if (propertyError) {
      setError(
        "The request was updated, but the property badge could not be updated: " +
        propertyError.message
      );
      return;
    }

    setProperties((previous) =>
      previous.map((record) =>
        record.id === item.id
          ? { ...record, status, admin_note: notes[item.id] || null }
          : record
      )
    );

    setNotice(`Property verification ${status}.`);
  }

  async function updateReport(
    item: PropertyReport,
    status: "investigating" | "resolved" | "dismissed"
  ) {
    setWorking(item.id);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("property_reports")
      .update({
        status,
        admin_note: notes[item.id] || null
      })
      .eq("id", item.id);

    setWorking("");

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setReports((previous) =>
      previous.map((record) =>
        record.id === item.id
          ? { ...record, status, admin_note: notes[item.id] || null }
          : record
      )
    );

    setNotice(`Report marked as ${status}.`);
  }

  function noteInput(id: string, placeholder: string) {
    return (
      <textarea
        value={notes[id] || ""}
        onChange={(e) =>
          setNotes((previous) => ({ ...previous, [id]: e.target.value }))
        }
        rows={2}
        maxLength={1000}
        placeholder={placeholder}
        className="mt-3 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900"
      />
    );
  }

  function statusBadge(status: string) {
    const style =
      status === "verified" || status === "resolved"
        ? "bg-green-100 text-green-800"
        : status === "rejected" || status === "dismissed"
        ? "bg-red-100 text-red-800"
        : "bg-amber-100 text-amber-800";

    return (
      <span className={`rounded-full px-3 py-1 text-xs font-bold ${style}`}>
        {status.toUpperCase()}
      </span>
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="font-semibold text-slate-700">
          Loading moderation dashboard...
        </p>
      </main>
    );
  }

  if (error === "You do not have administrator access.") {
    return (
      <main className="min-h-screen bg-slate-100 p-8 text-center">
        <h1 className="text-2xl font-black text-red-800">Access Denied</h1>
        <p className="mt-3 text-slate-700">{error}</p>
        <button
          onClick={() => router.push("/")}
          className="mt-5 rounded-lg bg-emerald-800 px-5 py-3 font-bold text-white"
        >
          Return Home
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <nav className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 px-6 py-5 text-white">
        <h1 className="text-xl font-black">VACANT RENTALS ADMIN</h1>
        <button
          onClick={() => router.push("/")}
          className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-950"
        >
          View Website
        </button>
      </nav>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
        <div>
          <h2 className="text-3xl font-black text-slate-950">
            Verification & Reports
          </h2>
          <p className="mt-2 text-slate-600">
            Review landlord requests, property verification and user reports.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
            {notice}
          </div>
        )}

        <section>
          <h2 className="mb-4 text-2xl font-extrabold text-slate-950">
            Landlord Verification ({landlords.length})
          </h2>

          {landlords.length === 0 ? (
            <p className="rounded-xl bg-white p-6 text-slate-600">
              No landlord verification requests yet.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {landlords.map((item) => (
                <article key={item.id} className="rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-950">
                      {item.full_name}
                    </h3>
                    {statusBadge(item.status)}
                  </div>

                  <p className="mt-3 text-sm text-slate-700">
                    Phone: {item.phone}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    User ID: {item.landlord_id}
                  </p>
                  <p className="mt-3 text-sm text-slate-600">
                    {item.notes || "No additional information supplied."}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Submitted: {new Date(item.created_at).toLocaleString()}
                  </p>

                  {item.admin_note && (
                    <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                      Previous note: {item.admin_note}
                    </p>
                  )}

                  {noteInput(item.id, "Add a note for the landlord...")}

                  {item.status !== "verified" && (
                    <button
                      disabled={working === item.id}
                      onClick={() => updateLandlord(item, "verified")}
                      className="mt-3 w-full rounded-lg bg-green-700 px-4 py-3 font-bold text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      Approve Landlord
                    </button>
                  )}

                  {item.status !== "rejected" && (
                    <button
                      disabled={working === item.id}
                      onClick={() => updateLandlord(item, "rejected")}
                      className="mt-2 w-full rounded-lg bg-red-700 px-4 py-3 font-bold text-white hover:bg-red-800 disabled:opacity-50"
                    >
                      Reject Request
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-2xl font-extrabold text-slate-950">
            Property Verification ({properties.length})
          </h2>

          {properties.length === 0 ? (
            <p className="rounded-xl bg-white p-6 text-slate-600">
              No property verification requests yet.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {properties.map((item) => (
                <article key={item.id} className="rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-950">
                      Property verification
                    </h3>
                    {statusBadge(item.status)}
                  </div>

                  <p className="mt-3 break-all text-sm text-slate-700">
                    Property ID: {item.property_id}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    Landlord ID: {item.landlord_id}
                  </p>
                  <p className="mt-3 text-sm text-slate-600">
                    {item.notes || "No additional information supplied."}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Submitted: {new Date(item.created_at).toLocaleString()}
                  </p>

                  {item.admin_note && (
                    <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                      Previous note: {item.admin_note}
                    </p>
                  )}

                  {noteInput(item.id, "Add a property verification note...")}

                  {item.status !== "verified" && (
                    <button
                      disabled={working === item.id}
                      onClick={() => updateProperty(item, "verified")}
                      className="mt-3 w-full rounded-lg bg-green-700 px-4 py-3 font-bold text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      Approve Property
                    </button>
                  )}

                  {item.status !== "rejected" && (
                    <button
                      disabled={working === item.id}
                      onClick={() => updateProperty(item, "rejected")}
                      className="mt-2 w-full rounded-lg bg-red-700 px-4 py-3 font-bold text-white hover:bg-red-800 disabled:opacity-50"
                    >
                      Reject Property
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-2xl font-extrabold text-slate-950">
            Suspicious Listing Reports ({reports.length})
          </h2>

          {reports.length === 0 ? (
            <p className="rounded-xl bg-white p-6 text-slate-600">
              No reports have been submitted.
            </p>
          ) : (
            <div className="space-y-4">
              {reports.map((item) => (
                <article key={item.id} className="rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-950">
                      {item.category.replaceAll("_", " ").toUpperCase()}
                    </h3>
                    {statusBadge(item.status)}
                  </div>

                  <p className="mt-3 text-sm leading-6 text-slate-700">
                    {item.description}
                  </p>
                  <p className="mt-3 break-all text-xs text-slate-500">
                    Property ID: {item.property_id}
                  </p>
                  {item.unit_id && (
                    <p className="mt-1 break-all text-xs text-slate-500">
                      Unit ID: {item.unit_id}
                    </p>
                  )}
                  <p className="mt-1 break-all text-xs text-slate-500">
                    Reporter ID: {item.reporter_id}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Submitted: {new Date(item.created_at).toLocaleString()}
                  </p>

                  {item.admin_note && (
                    <p className="mt-3 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                      Previous note: {item.admin_note}
                    </p>
                  )}

                  {noteInput(item.id, "Add an investigation note...")}

                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <button
                      disabled={working === item.id}
                      onClick={() => updateReport(item, "investigating")}
                      className="rounded-lg bg-amber-600 px-3 py-3 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Investigating
                    </button>
                    <button
                      disabled={working === item.id}
                      onClick={() => updateReport(item, "resolved")}
                      className="rounded-lg bg-green-700 px-3 py-3 text-sm font-bold text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      Resolved
                    </button>
                    <button
                      disabled={working === item.id}
                      onClick={() => updateReport(item, "dismissed")}
                      className="rounded-lg bg-slate-700 px-3 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      Dismiss
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
