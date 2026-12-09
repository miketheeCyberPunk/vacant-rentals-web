
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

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

export default function AddPropertyPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("Bedsitter");
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [otherDescription, setOtherDescription] = useState("");

  const [county, setCounty] = useState("");
  const [town, setTown] = useState("");
  const [estate, setEstate] = useState("");
  const [rent, setRent] = useState("");
  const [bathrooms, setBathrooms] = useState("1");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [depositRequired, setDepositRequired] = useState("no");
  const [depositAmount, setDepositAmount] = useState("");

  const [photos, setPhotos] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">("error");

  const inputStyle =
    "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200";

  function toggleFeature(feature: string) {
    setSelectedFeatures((current) =>
      current.includes(feature)
        ? current.filter((item) => item !== feature)
        : [...current, feature]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (Number(rent) <= 0) {
      setMessage("Enter a valid monthly rent.");
      return;
    }

    if (
      depositRequired === "yes" &&
      (!depositAmount || Number(depositAmount) < 0)
    ) {
      setMessage("Enter a valid security deposit amount.");
      return;
    }

    const cleanedPhone = phoneNumber.replace(/[\s+()-]/g, "");

    if (!/^\d{9,13}$/.test(cleanedPhone)) {
      setMessage("Enter a valid phone number, including the Kenyan country code if necessary.");
      return;
    }

    if (selectedFeatures.length === 0 && !otherDescription.trim()) {
      setMessage("Select at least one property feature or enter other details.");
      return;
    }

    if (photos.length > 8) {
      setMessage("You can upload a maximum of 8 photos.");
      return;
    }

    if (photos.some((photo) => photo.size > 5 * 1024 * 1024)) {
      setMessage("Each photo must be smaller than 5MB.");
      return;
    }

    if (photos.some((photo) => !photo.type.startsWith("image/"))) {
      setMessage("Please select image files only.");
      return;
    }

    const description = [
      ...selectedFeatures,
      ...(otherDescription.trim()
        ? [`Other: ${otherDescription.trim()}`]
        : [])
    ].join(", ");

    const bedroomsByType: Record<string, number> = {
      "Single Room": 0,
      Bedsitter: 0,
      Studio: 0,
      "1 Bedroom": 1,
      "2 Bedroom": 2,
      "3 Bedroom": 3
    };

    setLoading(true);

    let propertyId: string | null = null;
    const uploadedPaths: string[] = [];

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in before publishing a property.");
      }

      const { data: property, error } = await supabase
        .from("properties")
        .insert({
          landlord_id: user.id,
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
          status: "available",
          deposit_required: depositRequired === "yes",
          deposit_amount:
            depositRequired === "yes" ? Number(depositAmount) : null
        })
        .select("id")
        .single();

      if (error) throw error;

      propertyId = property.id;

      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        const safeName = photo.name.replace(/[^a-zA-Z0-9.-]/g, "-");
        const path = `${user.id}/${property.id}/${Date.now()}-${i}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("property-photos")
          .upload(path, photo);

        if (uploadError) throw uploadError;

        uploadedPaths.push(path);

        const { error: imageError } = await supabase
          .from("property_images")
          .insert({
            property_id: property.id,
            landlord_id: user.id,
            storage_path: path
          });

        if (imageError) throw imageError;
      }

      setMessageType("success");
      setMessage("Property published successfully!");

      router.push("/dashboard");
      router.refresh();

    } catch (error) {
      if (uploadedPaths.length > 0) {
        await supabase.storage
          .from("property-photos")
          .remove(uploadedPaths);
      }

      if (propertyId) {
        await supabase
          .from("properties")
          .delete()
          .eq("id", propertyId);
      }

      setMessageType("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while publishing."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">

        <a
          href="/dashboard"
          className="font-bold text-emerald-800 hover:text-emerald-950"
        >
          ← Back to Dashboard
        </a>

        <h1 className="mt-6 text-3xl font-bold text-slate-950">
          List Your Property
        </h1>

        <p className="mt-2 text-slate-600">
          Enter your property details to reach people looking for rental houses.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Property Information
            </h2>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                Property / Building Name
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Green View Apartments"
                className={inputStyle}
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                County
              </label>
              <select
                required
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                className={inputStyle}
              >
                <option value="">Select county</option>
                {counties.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block font-bold text-slate-800">
                  Town
                </label>
                <input
                  required
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  placeholder="e.g. Kericho Town"
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-2 block font-bold text-slate-800">
                  Estate / Area
                </label>
                <input
                  required
                  value={estate}
                  onChange={(e) => setEstate(e.target.value)}
                  placeholder="e.g. Green Estate"
                  className={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                House Type
              </label>
              <select
                required
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className={inputStyle}
              >
                {propertyTypes.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                Property Features / Description
              </label>
              <p className="mb-3 text-sm text-slate-500">
                Select all features that apply to this property.
              </p>

              <div className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
                {descriptionOptions.map((feature) => (
                  <label
                    key={feature}
                    className="flex items-center gap-3 text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={selectedFeatures.includes(feature)}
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
                  value={otherDescription}
                  onChange={(e) => setOtherDescription(e.target.value)}
                  placeholder="Enter any other important property details..."
                  className={inputStyle}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Rental Details
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block font-bold text-slate-800">
                  Monthly Rent (KSh)
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  value={rent}
                  onChange={(e) => setRent(e.target.value)}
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
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className={inputStyle}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <h3 className="text-lg font-bold text-slate-900">
                Security Deposit
              </h3>

              <label className="mb-2 mt-4 block font-medium text-slate-800">
                Is a security deposit required?
              </label>

              <select
                value={depositRequired}
                onChange={(e) => setDepositRequired(e.target.value)}
                className={inputStyle}
              >
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>

              {depositRequired === "yes" && (
                <div className="mt-4">
                  <label className="mb-2 block font-bold text-slate-800">
                    Deposit Amount (KSh)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="5000"
                    className={inputStyle}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                Physical Address / Directions
              </label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Near Kericho Town Centre"
                className={inputStyle}
              />
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">
              Landlord Contact
            </h2>

            <p className="text-sm text-slate-600">
              Enter the phone number that house hunters should use to call or
              contact you through WhatsApp.
            </p>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                Phone Number
              </label>
              <input
                required
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. 0712345678 or 254712345678"
                className={inputStyle}
              />
              <p className="mt-2 text-sm text-slate-500">
                This same number will be used for calls and WhatsApp messages.
              </p>
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-bold text-slate-900">
              Property Photos
            </h2>

            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setPhotos(Array.from(e.target.files || []))}
              className={inputStyle}
            />

            <p className="mt-2 text-sm text-slate-500">
              Upload up to 8 photos. Each photo must be 5MB or smaller.
            </p>

            {photos.length > 0 && (
              <p className="mt-2 text-sm font-medium text-emerald-800">
                {photos.length} photo(s) selected.
              </p>
            )}
          </section>

          {message && (
            <div
              role="alert"
              className={`rounded-lg p-4 text-sm font-medium ${
                messageType === "success"
                  ? "bg-emerald-50 text-emerald-900"
                  : "bg-red-50 text-red-800"
              }`}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-800 px-6 py-4 font-bold text-white transition hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Publishing Property..." : "Publish Property"}
          </button>

        </form>
      </div>
    </main>
  );
}
