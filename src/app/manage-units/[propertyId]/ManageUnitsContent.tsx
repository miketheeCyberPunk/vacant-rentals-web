
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Unit = {
  id: string;
  unit_number: string;
  property_type: string;
  description: string | null;
  bedrooms: number;
  bathrooms: number;
  monthly_rent: number;
  deposit_required: boolean;
  deposit_amount: number | null;
  contact_phone: string | null;
  status: string;
};

type Property = {
  id: string;
  title: string;
  county: string;
  town: string;
  estate: string;
};

const propertyTypes = [
  "Single Room",
  "Bedsitter",
  "Studio",
  "1 Bedroom",
  "2 Bedroom",
  "3 Bedroom"
];

const descriptionOptions = [
  "Self-contained",
  "Shared bathroom",
  "Shared kitchen",
  "Private kitchen",
  "Water available",
  "Electricity available",
  "Parking available",
  "Secure compound",
  "Near main road"
];

const bedroomsByType: Record<string, number> = {
  "Single Room": 0,
  Bedsitter: 0,
  Studio: 0,
  "1 Bedroom": 1,
  "2 Bedroom": 2,
  "3 Bedroom": 3
};

const inputStyle =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200";

function UnitForm({
  values,
  setValues,
  onSubmit,
  onCancel,
  saving,
  submitLabel
}: {
  values: {
    unitNumber: string;
    propertyType: string;
    features: string[];
    otherDescription: string;
    bathrooms: string;
    rent: string;
    depositRequired: string;
    depositAmount: string;
    contactPhone: string;
  };
  setValues: (values: any) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel?: () => void;
  saving: boolean;
  submitLabel: string;
}) {
  function update(field: string, value: any) {
    setValues((current: any) => ({ ...current, [field]: value }));
  }

  function toggleFeature(feature: string) {
    const features = values.features.includes(feature)
      ? values.features.filter((item) => item !== feature)
      : [...values.features, feature];

    update("features", features);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-2 block font-bold text-slate-800">
            Unit Number
          </label>
          <input
            required
            value={values.unitNumber}
            onChange={(e) => update("unitNumber", e.target.value)}
            placeholder="e.g. A1, A2, B1"
            className={inputStyle}
          />
        </div>

        <div>
          <label className="mb-2 block font-bold text-slate-800">
            House Type
          </label>
          <select
            value={values.propertyType}
            onChange={(e) => update("propertyType", e.target.value)}
            className={inputStyle}
          >
            {propertyTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-2 block font-bold text-slate-800">
          Unit Features / Description
        </label>
        <p className="mb-3 text-sm text-slate-500">
          Select all features that apply to this unit.
        </p>

        <div className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
          {descriptionOptions.map((feature) => (
            <label
              key={feature}
              className="flex items-center gap-3 text-slate-800"
            >
              <input
                type="checkbox"
                checked={values.features.includes(feature)}
                onChange={() => toggleFeature(feature)}
                className="h-4 w-4 accent-emerald-800"
              />
              {feature}
            </label>
          ))}
        </div>

        <div className="mt-4">
          <label className="mb-2 block font-bold text-slate-800">
            Other Details (Optional)
          </label>
          <textarea
            rows={3}
            value={values.otherDescription}
            onChange={(e) => update("otherDescription", e.target.value)}
            placeholder="Enter any other important details..."
            className={inputStyle}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-2 block font-bold text-slate-800">
            Monthly Rent (KSh)
          </label>
          <input
            required
            type="number"
            min="1"
            value={values.rent}
            onChange={(e) => update("rent", e.target.value)}
            placeholder="5000"
            className={inputStyle}
          />
        </div>

        <div>
          <label className="mb-2 block font-bold text-slate-800">
            Bathrooms
          </label>
          <input
            required
            type="number"
            min="0"
            value={values.bathrooms}
            onChange={(e) => update("bathrooms", e.target.value)}
            className={inputStyle}
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 p-5">
        <label className="mb-2 block font-bold text-slate-800">
          Security Deposit Required?
        </label>
        <select
          value={values.depositRequired}
          onChange={(e) => update("depositRequired", e.target.value)}
          className={inputStyle}
        >
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </select>

        {values.depositRequired === "yes" && (
          <div className="mt-4">
            <label className="mb-2 block font-bold text-slate-800">
              Deposit Amount (KSh)
            </label>
            <input
              required
              type="number"
              min="0"
              value={values.depositAmount}
              onChange={(e) => update("depositAmount", e.target.value)}
              placeholder="5000"
              className={inputStyle}
            />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <label className="mb-2 block font-bold text-slate-800">
          Contact Phone Number
        </label>
        <p className="mb-3 text-sm text-slate-600">
          Enter the number of the person handling enquiries for this unit.
          This can be a landlord, agent, caretaker or property manager.
        </p>
        <input
          required
          type="tel"
          value={values.contactPhone}
          onChange={(e) => update("contactPhone", e.target.value)}
          placeholder="e.g. 0712345678"
          className={inputStyle}
        />
        <p className="mt-2 text-xs text-slate-500">
          This number will be used for calls and WhatsApp enquiries.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-emerald-800 px-6 py-3 font-bold text-white hover:bg-emerald-950 disabled:opacity-60"
        >
          {saving ? "Saving..." : submitLabel}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-6 py-3 font-bold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

const emptyForm = {
  unitNumber: "",
  propertyType: "Bedsitter",
  features: [] as string[],
  otherDescription: "",
  bathrooms: "1",
  rent: "",
  depositRequired: "no",
  depositAmount: "",
  contactPhone: ""
};

export default function ManageUnitsPage() {
  const params = useParams();
  const propertyId = params.propertyId as string;

  const [property, setProperty] = useState<Property | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingSaving, setEditingSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [addForm, setAddForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);

  function buildDescription(features: string[], other: string) {
    return [
      ...features,
      ...(other.trim() ? [`Other: ${other.trim()}`] : [])
    ].join(", ");
  }

  function splitDescription(description: string | null) {
    const parts = (description || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    return {
      features: parts.filter((part) => descriptionOptions.includes(part)),
      otherDescription: parts
        .filter(
          (part) =>
            !descriptionOptions.includes(part)
        )
        .map((part) => part.replace(/^Other:\s*/, ""))
        .join(", ")
    };
  }

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      if (!propertyId) {
        throw new Error("Property ID is missing from the page address.");
      }

      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in before managing your units.");
      }

      const { data: building, error: buildingError } = await supabase
        .from("properties")
        .select("id, title, county, town, estate")
        .eq("id", propertyId)
        .eq("landlord_id", user.id)
        .single();

      if (buildingError) {
        throw new Error("Building error: " + buildingError.message);
      }

      setProperty(building);

      const { data: unitData, error: unitError } = await supabase
        .from("property_units")
        .select("*")
        .eq("property_id", propertyId)
        .order("created_at", { ascending: true });

      if (unitError) {
        throw new Error("Units error: " + unitError.message);
      }

      setUnits((unitData || []) as Unit[]);
    } catch (err) {
      console.error("Unit loading error:", err);
      setError(err instanceof Error ? err.message : JSON.stringify(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [propertyId]);

  async function addUnit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!addForm.unitNumber.trim()) {
      setError("Please enter a unit number.");
      return;
    }

    if (!addForm.rent || Number(addForm.rent) <= 0) {
      setError("Enter a valid monthly rent.");
      return;
    }

    if (!addForm.contactPhone.trim()) {
      setError("Please enter a contact phone number.");
      return;
    }

    if (
      addForm.depositRequired === "yes" &&
      (!addForm.depositAmount || Number(addForm.depositAmount) < 0)
    ) {
      setError("Enter a valid deposit amount.");
      return;
    }

    if (
      addForm.features.length === 0 &&
      !addForm.otherDescription.trim()
    ) {
      setError("Select at least one feature or enter other details.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in again.");
      }

      const { error: insertError } = await supabase
        .from("property_units")
        .insert({
          property_id: propertyId,
          landlord_id: user.id,
          unit_number: addForm.unitNumber.trim(),
          property_type: addForm.propertyType,
          description: buildDescription(
            addForm.features,
            addForm.otherDescription
          ),
          bedrooms: bedroomsByType[addForm.propertyType] ?? 0,
          bathrooms: Number(addForm.bathrooms),
          monthly_rent: Number(addForm.rent),
          deposit_required: addForm.depositRequired === "yes",
          deposit_amount:
            addForm.depositRequired === "yes"
              ? Number(addForm.depositAmount)
              : null,
          contact_phone: addForm.contactPhone.trim(),
          status: "available"
        });

      if (insertError) {
        if (insertError.code === "23505") {
          throw new Error("This unit number already exists in this building.");
        }
        throw new Error("Saving unit failed: " + insertError.message);
      }

      setMessage("Unit added successfully!");
      setAddForm(emptyForm);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(unit: Unit) {
    const description = splitDescription(unit.description);

    setEditForm({
      unitNumber: unit.unit_number,
      propertyType: unit.property_type,
      features: description.features,
      otherDescription: description.otherDescription,
      bathrooms: String(unit.bathrooms),
      rent: String(unit.monthly_rent),
      depositRequired: unit.deposit_required ? "yes" : "no",
      depositAmount:
        unit.deposit_amount === null ? "" : String(unit.deposit_amount),
      contactPhone: unit.contact_phone || ""
    });

    setEditingUnitId(unit.id);
    setError("");
    setMessage("");
  }

  async function saveUnitChanges(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!editingUnitId) return;

    setError("");
    setMessage("");

    if (!editForm.unitNumber.trim()) {
      setError("Please enter a unit number.");
      return;
    }

    if (!editForm.rent || Number(editForm.rent) <= 0) {
      setError("Enter a valid monthly rent.");
      return;
    }

    if (!editForm.contactPhone.trim()) {
      setError("Please enter a contact phone number.");
      return;
    }

    if (
      editForm.depositRequired === "yes" &&
      (!editForm.depositAmount || Number(editForm.depositAmount) < 0)
    ) {
      setError("Enter a valid deposit amount.");
      return;
    }

    if (
      editForm.features.length === 0 &&
      !editForm.otherDescription.trim()
    ) {
      setError("Select at least one feature or enter other details.");
      return;
    }

    setEditingSaving(true);

    try {
      const { error: updateError } = await supabase
        .from("property_units")
        .update({
          unit_number: editForm.unitNumber.trim(),
          property_type: editForm.propertyType,
          description: buildDescription(
            editForm.features,
            editForm.otherDescription
          ),
          bedrooms: bedroomsByType[editForm.propertyType] ?? 0,
          bathrooms: Number(editForm.bathrooms),
          monthly_rent: Number(editForm.rent),
          deposit_required: editForm.depositRequired === "yes",
          deposit_amount:
            editForm.depositRequired === "yes"
              ? Number(editForm.depositAmount)
              : null,
          contact_phone: editForm.contactPhone.trim()
        })
        .eq("id", editingUnitId)
        .eq("property_id", propertyId);

      if (updateError) {
        if (updateError.code === "23505") {
          throw new Error("That unit number already exists in this building.");
        }
        throw new Error("Updating unit failed: " + updateError.message);
      }

      setEditingUnitId(null);
      setMessage("Unit updated successfully!");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setEditingSaving(false);
    }
  }

  async function updateStatus(unitId: string, status: string) {
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("property_units")
      .update({ status })
      .eq("id", unitId)
      .eq("property_id", propertyId);

    if (updateError) {
      setError("Status update failed: " + updateError.message);
      return;
    }

    setMessage("Unit availability updated.");
    await loadData();
  }

  async function deleteUnit(unitId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this unit?"
    );

    if (!confirmed) return;

    const { error: deleteError } = await supabase
      .from("property_units")
      .delete()
      .eq("id", unitId)
      .eq("property_id", propertyId);

    if (deleteError) {
      setError("Delete failed: " + deleteError.message);
      return;
    }

    if (editingUnitId === unitId) {
      setEditingUnitId(null);
    }

    setMessage("Unit deleted successfully.");
    await loadData();
  }

  const available = units.filter((unit) => unit.status === "available").length;
  const occupied = units.filter((unit) => unit.status === "occupied").length;
  const booked = units.filter((unit) => unit.status === "booked").length;

  return (
    <main className="min-h-screen bg-slate-100">
      <nav className="flex items-center justify-between bg-emerald-900 px-6 py-5 text-white">
        <Link href="/" className="text-xl font-extrabold">
          VACANT RENTALS
        </Link>
        <Link href="/dashboard" className="text-sm font-semibold">
          Dashboard
        </Link>
      </nav>

      <div className="mx-auto max-w-6xl px-4 py-10">
        {loading && (
          <p className="text-slate-700">Loading building information...</p>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 font-medium text-red-800">
            {error}
          </div>
        )}

        {!loading && property && (
          <>
            <div className="mb-8">
              <p className="font-semibold text-emerald-800">
                PROPERTY MANAGEMENT
              </p>
              <h1 className="mt-2 text-3xl font-bold text-slate-950">
                {property.title}
              </h1>
              <p className="mt-2 text-slate-600">
                {property.estate}, {property.town}, {property.county}
              </p>
            </div>

            <div className="mb-8 grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl bg-white p-5 shadow">
                <p className="font-medium text-slate-600">Total Units</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {units.length}
                </p>
              </div>
              <div className="rounded-xl bg-white p-5 shadow">
                <p className="font-medium text-slate-600">Vacant</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">
                  {available}
                </p>
              </div>
              <div className="rounded-xl bg-white p-5 shadow">
                <p className="font-medium text-slate-600">Occupied</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {occupied}
                </p>
              </div>
              <div className="rounded-xl bg-white p-5 shadow">
                <p className="font-medium text-slate-600">Booked</p>
                <p className="mt-2 text-3xl font-bold text-amber-600">
                  {booked}
                </p>
              </div>
            </div>

            <section className="mb-10 rounded-xl bg-white p-6 shadow">
              <h2 className="mb-5 text-2xl font-bold text-slate-950">
                Add a Rental Unit
              </h2>

              <UnitForm
                values={addForm}
                setValues={setAddForm}
                onSubmit={addUnit}
                saving={saving}
                submitLabel="+ Add Unit"
              />
            </section>

            <section className="rounded-xl bg-white p-6 shadow">
              <h2 className="mb-5 text-2xl font-bold text-slate-950">
                Units in This Building
              </h2>

              {units.length === 0 && (
                <p className="text-slate-600">No units have been added yet.</p>
              )}

              <div className="space-y-4">
                {units.map((unit) => (
                  <div
                    key={unit.id}
                    className="rounded-xl border border-slate-200 p-5"
                  >
                    {editingUnitId === unit.id ? (
                      <div>
                        <h3 className="mb-5 text-xl font-bold text-emerald-900">
                          Edit Unit {unit.unit_number}
                        </h3>

                        <UnitForm
                          values={editForm}
                          setValues={setEditForm}
                          onSubmit={saveUnitChanges}
                          onCancel={() => setEditingUnitId(null)}
                          saving={editingSaving}
                          submitLabel="Save Changes"
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col justify-between gap-4 sm:flex-row">
                        <div>
                          <h3 className="text-xl font-bold text-slate-950">
                            Unit {unit.unit_number}
                          </h3>
                          <p className="mt-1 text-slate-600">
                            {unit.property_type}
                          </p>
                          <p className="mt-2 font-bold text-emerald-800">
                            KSh {Number(unit.monthly_rent).toLocaleString()} / month
                          </p>
                          <p className="mt-1 text-sm text-slate-600">
                            Deposit:{" "}
                            {unit.deposit_required
                              ? `KSh ${Number(unit.deposit_amount).toLocaleString()}`
                              : "Not required"}
                          </p>

                          {unit.description && (
                            <p className="mt-2 text-sm text-slate-600">
                              {unit.description}
                            </p>
                          )}

                          <p className="mt-3 text-sm font-semibold text-slate-700">
                            Enquiries contact: {unit.contact_phone || "Not added yet"}
                          </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:min-w-48">
                          <label className="text-sm font-bold text-slate-700">
                            Availability
                          </label>
                          <select
                            value={unit.status}
                            onChange={(e) =>
                              updateStatus(unit.id, e.target.value)
                            }
                            className={inputStyle}
                          >
                            <option value="available">Vacant</option>
                            <option value="occupied">Occupied</option>
                            <option value="booked">Booked</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => startEditing(unit)}
                            className="rounded-lg bg-emerald-800 px-4 py-2 font-semibold text-white hover:bg-emerald-950"
                          >
                            Edit Unit
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteUnit(unit.id)}
                            className="rounded-lg border border-red-300 px-4 py-2 font-semibold text-red-700 hover:bg-red-50"
                          >
                            Delete Unit
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {message && (
              <p className="mt-5 rounded-lg bg-emerald-50 p-4 font-medium text-emerald-900">
                {message}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
