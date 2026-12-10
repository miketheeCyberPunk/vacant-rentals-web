
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const counties = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet",
  "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado",
  "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga",
  "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia",
  "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit",
  "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi",
  "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua",
  "Nyeri", "Samburu", "Siaya", "Taita-Taveta",
  "Tana River", "Tharaka-Nithi", "Trans Nzoia",
  "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot",
];

const propertyTypes = [
  "Single Room",
  "Bedsitter",
  "Studio",
  "1 Bedroom",
  "2 Bedroom",
  "3 Bedroom",
];

const features = [
  "Self-contained",
  "Shared bathroom",
  "Shared kitchen",
  "Private kitchen",
  "Water available",
  "Electricity available",
  "Parking available",
  "Secure compound",
  "Near main road",
];

const bedroomsByType: Record<string, number> = {
  "Single Room": 0,
  Bedsitter: 0,
  Studio: 0,
  "1 Bedroom": 1,
  "2 Bedroom": 2,
  "3 Bedroom": 3,
};

type ExistingPhoto = {
  id: string;
  storage_path: string;
  image_url: string;
};

const inputStyle =
  "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";

export default function EditPropertyContent() {
  const params = useParams();
  const router = useRouter();
  const propertyId = params.propertyId as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("Bedsitter");
  const [county, setCounty] = useState("");
  const [town, setTown] = useState("");
  const [estate, setEstate] = useState("");
  const [rent, setRent] = useState("");
  const [bathrooms, setBathrooms] = useState("1");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [otherDescription, setOtherDescription] = useState("");

  const [depositRequired, setDepositRequired] = useState("no");
  const [depositAmount, setDepositAmount] = useState("");

  const [existingPhotos, setExistingPhotos] = useState<ExistingPhoto[]>([]);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);

  useEffect(() => {
    async function loadProperty() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: property, error: propertyError } = await supabase
          .from("properties")
          .select("*")
          .eq("id", propertyId)
          .eq("landlord_id", user.id)
          .single();

        if (propertyError) throw propertyError;

        setTitle(property.title || "");
        setPropertyType(property.property_type || "Bedsitter");
        setCounty(property.county || "");
        setTown(property.town || "");
        setEstate(property.estate || "");
        setRent(String(property.monthly_rent ?? ""));
        setBathrooms(String(property.bathrooms ?? 1));
        setAddress(property.address || "");
        setPhoneNumber(property.whatsapp_number || "");

        setDepositRequired(property.deposit_required ? "yes" : "no");
        setDepositAmount(
          property.deposit_amount != null
            ? String(property.deposit_amount)
            : ""
        );

        const description = property.description || "";
        const descriptionParts = description
          .split(",")
          .map((part: string) => part.trim())
          .filter(Boolean);

        const matchedFeatures = descriptionParts.filter(
          (part: string) => features.includes(part)
        );

        const otherParts = descriptionParts.filter(
          (part: string) => !features.includes(part)
        );

        setSelectedFeatures(matchedFeatures);

        setOtherDescription(
          otherParts
            .map((part: string) =>
              part.startsWith("Other: ")
                ? part.substring(7)
                : part
            )
            .join(", ")
        );

        const { data: photos, error: photoError } = await supabase
          .from("property_images")
          .select("id, storage_path")
          .eq("property_id", propertyId)
          .eq("landlord_id", user.id)
          .order("created_at", { ascending: true });

        if (photoError) throw photoError;

        setExistingPhotos(
          (photos || []).map((photo) => ({
            ...photo,
            image_url: supabase.storage
              .from("property-photos")
              .getPublicUrl(photo.storage_path).data.publicUrl,
          }))
        );
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load property details."
        );
      } finally {
        setLoading(false);
      }
    }

    if (propertyId) loadProperty();
  }, [propertyId, router]);

  function toggleFeature(feature: string) {
    setSelectedFeatures((current) =>
      current.includes(feature)
        ? current.filter((item) => item !== feature)
        : [...current, feature]
    );
  }

  function handlePhotoSelection(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files || []);

    const validFiles = files.filter((file) => {
      if (!file.type.startsWith("image/")) {
        setError(`${file.name} is not an image.`);
        return false;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} exceeds the 5MB limit.`);
        return false;
      }

      return true;
    });

    if (existingPhotos.length + newPhotos.length + validFiles.length > 8) {
      setError("You can have a maximum of 8 property photos.");
      event.target.value = "";
      return;
    }

    setError("");
    setNewPhotos((current) => [...current, ...validFiles]);
    event.target.value = "";
  }

  function removeNewPhoto(index: number) {
    setNewPhotos((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  async function removeExistingPhoto(photo: ExistingPhoto) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this photo?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const { error: storageError } = await supabase.storage
        .from("property-photos")
        .remove([photo.storage_path]);

      if (storageError) throw storageError;

      const { error: databaseError } = await supabase
        .from("property_images")
        .delete()
        .eq("id", photo.id)
        .eq("property_id", propertyId);

      if (databaseError) {
        setError(
          "The photo file was removed, but its database record could not be deleted. Please contact support."
        );
        return;
      }

      setExistingPhotos((current) =>
        current.filter((item) => item.id !== photo.id)
      );

      setMessage("Photo removed successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to remove photo."
      );
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    const cleanedPhone = phoneNumber.replace(/[^\d]/g, "");

    if (!title.trim() || !county || !town.trim() || !rent || !phoneNumber.trim()) {
      setError("Please complete all required fields.");
      setSaving(false);
      return;
    }

    if (Number(rent) <= 0) {
      setError("Monthly rent must be greater than zero.");
      setSaving(false);
      return;
    }

    if (cleanedPhone.length < 9 || cleanedPhone.length > 13) {
      setError("Enter a valid phone number.");
      setSaving(false);
      return;
    }

    if (
      depositRequired === "yes" &&
      (!depositAmount || Number(depositAmount) <= 0)
    ) {
      setError("Enter a valid deposit amount.");
      setSaving(false);
      return;
    }

    if (selectedFeatures.length === 0 && !otherDescription.trim()) {
      setError("Select at least one property feature or provide a description.");
      setSaving(false);
      return;
    }

    if (existingPhotos.length + newPhotos.length === 0) {
      setError("Please keep or upload at least one property photo.");
      setSaving(false);
      return;
    }

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.push("/login");
        return;
      }

      const description = [
        ...selectedFeatures,
        ...(otherDescription.trim()
          ? [`Other: ${otherDescription.trim()}`]
          : []),
      ].join(", ");

      const { error: updateError } = await supabase
        .from("properties")
        .update({
          title: title.trim(),
          description,
          property_type: propertyType,
          county,
          town: town.trim(),
          estate: estate.trim(),
          monthly_rent: Number(rent),
          bedrooms: bedroomsByType[propertyType] ?? 0,
          bathrooms: Number(bathrooms),
          address: address.trim(),
          whatsapp_number: cleanedPhone,
          deposit_required: depositRequired === "yes",
          deposit_amount:
            depositRequired === "yes" ? Number(depositAmount) : null,
        })
        .eq("id", propertyId)
        .eq("landlord_id", user.id);

      if (updateError) throw updateError;

      const uploadedPaths: string[] = [];

      if (newPhotos.length > 0) {
        for (let i = 0; i < newPhotos.length; i++) {
          const file = newPhotos[i];

          const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
          const path = `${user.id}/${propertyId}/${Date.now()}-${i}-${safeName}`;

          const { error: uploadError } = await supabase.storage
            .from("property-photos")
            .upload(path, file);

          if (uploadError) {
            await supabase.storage
              .from("property-photos")
              .remove(uploadedPaths);

            throw uploadError;
          }

          uploadedPaths.push(path);
        }

        const imageRows = uploadedPaths.map((path) => ({
          property_id: propertyId,
          landlord_id: user.id,
          storage_path: path,
        }));

        const { error: imageError } = await supabase
          .from("property_images")
          .insert(imageRows);

        if (imageError) {
          await supabase.storage
            .from("property-photos")
            .remove(uploadedPaths);

          throw imageError;
        }
      }

      setMessage("Property updated successfully!");

      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1200);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update property."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="font-semibold text-gray-600">
          Loading property details...
        </p>
      </main>
    );
  }

  if (error && !title) {
    return (
      <main className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-xl rounded-xl bg-white p-6 shadow">
          <p className="text-red-600">{error}</p>
          <Link
            href="/dashboard"
            className="mt-5 inline-block font-semibold text-emerald-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <nav className="bg-emerald-800 px-6 py-4 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="text-xl font-bold">
            VACANT RENTALS
          </Link>

          <Link
            href="/dashboard"
            className="rounded-lg bg-white/10 px-4 py-2 text-sm hover:bg-white/20"
          >
            Back to Dashboard
          </Link>
        </div>
      </nav>

      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="mb-7">
          <h1 className="text-3xl font-bold text-gray-900">
            Edit Property
          </h1>
          <p className="mt-2 text-gray-600">
            Update your property information and manage its photos.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-8 rounded-2xl bg-white p-6 shadow-sm md:p-8"
        >
          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700">
              {message}
            </div>
          )}

          <section>
            <h2 className="mb-5 text-xl font-bold text-gray-900">
              Property Information
            </h2>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Property Title *
                </label>
                <input
                  className={inputStyle}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Property Type *
                </label>
                <select
                  className={inputStyle}
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                >
                  {propertyTypes.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  County *
                </label>
                <select
                  className={inputStyle}
                  value={county}
                  onChange={(e) => setCounty(e.target.value)}
                  required
                >
                  <option value="">Select County</option>
                  {counties.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-medium text-gray-700">
                    Town *
                  </label>
                  <input
                    className={inputStyle}
                    value={town}
                    onChange={(e) => setTown(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium text-gray-700">
                    Estate
                  </label>
                  <input
                    className={inputStyle}
                    value={estate}
                    onChange={(e) => setEstate(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Additional Address
                </label>
                <input
                  className={inputStyle}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
            </div>
          </section>

          <hr />

          <section>
            <h2 className="mb-5 text-xl font-bold text-gray-900">
              Property Features
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {features.map((feature) => (
                <label
                  key={feature}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3"
                >
                  <input
                    type="checkbox"
                    checked={selectedFeatures.includes(feature)}
                    onChange={() => toggleFeature(feature)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  <span className="text-sm text-gray-700">{feature}</span>
                </label>
              ))}
            </div>

            <div className="mt-5">
              <label className="mb-2 block font-medium text-gray-700">
                Other Description
              </label>
              <textarea
                className={inputStyle}
                rows={3}
                value={otherDescription}
                onChange={(e) => setOtherDescription(e.target.value)}
                placeholder="Add any other important details..."
              />
            </div>
          </section>

          <hr />

          <section>
            <h2 className="mb-5 text-xl font-bold text-gray-900">
              Rental Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Monthly Rent (KSh) *
                </label>
                <input
                  type="number"
                  min="1"
                  className={inputStyle}
                  value={rent}
                  onChange={(e) => setRent(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Bathrooms
                </label>
                <input
                  type="number"
                  min="0"
                  className={inputStyle}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-2 block font-medium text-gray-700">
                Is a Deposit Required?
              </label>
              <select
                className={inputStyle}
                value={depositRequired}
                onChange={(e) => setDepositRequired(e.target.value)}
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </div>

            {depositRequired === "yes" && (
              <div className="mt-5">
                <label className="mb-2 block font-medium text-gray-700">
                  Deposit Amount (KSh) *
                </label>
                <input
                  type="number"
                  min="1"
                  className={inputStyle}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  required
                />
              </div>
            )}
          </section>

          <hr />

          <section>
            <h2 className="mb-5 text-xl font-bold text-gray-900">
              Contact Information
            </h2>

            <label className="mb-2 block font-medium text-gray-700">
              WhatsApp / Phone Number *
            </label>
            <input
              type="tel"
              className={inputStyle}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
            />
          </section>

          <hr />

          <section>
            <h2 className="mb-2 text-xl font-bold text-gray-900">
              Property Photos
            </h2>

            <p className="mb-5 text-sm text-gray-500">
              You can keep your existing photos, remove them or add new ones.
              Maximum 8 photos in total, 5MB per photo.
            </p>

            {existingPhotos.length > 0 && (
              <>
                <h3 className="mb-3 font-semibold text-gray-700">
                  Existing Photos
                </h3>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {existingPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className="overflow-hidden rounded-xl border"
                    >
                      <img
                        src={photo.image_url}
                        alt="Property"
                        className="h-36 w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => removeExistingPhoto(photo)}
                        className="w-full bg-red-50 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                      >
                        Remove Photo
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {newPhotos.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-3 font-semibold text-gray-700">
                  New Photos
                </h3>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {newPhotos.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      className="overflow-hidden rounded-xl border"
                    >
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="h-36 w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => removeNewPhoto(index)}
                        className="w-full bg-red-50 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                      >
                        Remove Photo
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5">
              <label className="mb-2 block font-medium text-gray-700">
                Add More Photos
              </label>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelection}
                disabled={existingPhotos.length + newPhotos.length >= 8}
                className="w-full rounded-lg border border-gray-300 p-3 text-sm"
              />
            </div>
          </section>

          <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-emerald-700 px-6 py-4 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving Changes..." : "Save Property Changes"}
            </button>

            <Link
              href="/dashboard"
              className="rounded-lg border border-gray-300 px-6 py-4 text-center font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
