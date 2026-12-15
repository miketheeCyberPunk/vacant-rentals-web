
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
  coverImage: string | null;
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

const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10";

const navigation = [
  { label: "Overview", icon: "⌂", href: "#overview", section: "overview" },
  { label: "My Buildings", icon: "▦", href: "#buildings", section: "buildings" },
  { label: "Add Building", icon: "+", href: "/add-property", section: "add" },
  { label: "Manage Units", icon: "▤", href: "#buildings", section: "units" },
  {
    label: "Verification",
    icon: "◈",
    href: "#verification",
    section: "verification",
  },
];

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
  const [propertyNotes, setPropertyNotes] = useState<Record<string, string>>(
    {}
  );
  const [submitting, setSubmitting] = useState("");
  const [deletingPropertyId, setDeletingPropertyId] = useState("");
  const [propertyToDelete, setPropertyToDelete] = useState<Property | null>(
    null
  );
  const [notice, setNotice] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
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

        const rawProperties = propertyData || [];
        const propertyIds = rawProperties.map((property) => property.id);
        const coverImages: Record<string, string> = {};

        // Load uploaded property photos.
        if (propertyIds.length > 0) {
          const { data: imageRows, error: imageError } = await supabase
            .from("property_images")
            .select("property_id, storage_path, created_at")
            .in("property_id", propertyIds)
            .eq("landlord_id", user.id)
            .order("created_at", { ascending: true });

          if (imageError) throw imageError;

          (imageRows || []).forEach((image) => {
            if (
              image.property_id &&
              image.storage_path &&
              !coverImages[image.property_id]
            ) {
              const { data } = supabase.storage
                .from("property-photos")
                .getPublicUrl(image.storage_path);

              coverImages[image.property_id] = data.publicUrl;
            }
          });
        }

        const preparedProperties: Property[] = rawProperties.map(
          (property) => ({
            ...property,
            coverImage: coverImages[property.id] || null,
          })
        );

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

        (
          (verificationData as PropertyVerificationRow[] | null) || []
        ).forEach((item) => {
          verificationMap[item.property_id] = {
            id: item.id,
            status: item.status,
            admin_note: item.admin_note,
          };
        });

        setProperties(preparedProperties);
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
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      result = await supabase.from("landlord_verifications").insert({
        landlord_id: user.id,
        full_name: fullName.trim(),
        phone: phone.trim(),
        notes: landlordNotes.trim(),
        status: "pending",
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
      admin_note: null,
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
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      result = await supabase.from("property_verifications").insert({
        property_id: propertyId,
        landlord_id: user.id,
        notes,
        status: "pending",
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
        admin_note: null,
      },
    }));

    setNotice("Property verification request submitted.");
  }

  async function deleteProperty() {
    if (!propertyToDelete) return;

    const property = propertyToDelete;

    setError("");
    setNotice("");
    setDeletingPropertyId(property.id);

    try {
      const {
        data: { user },
        error: authError,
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
      setPropertyToDelete(null);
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

  function propertyUnits(propertyId: string) {
    return units.filter((unit) => unit.property_id === propertyId);
  }

  function statusStyle(status?: string) {
    if (status === "verified")
      return "bg-emerald-50 text-emerald-800 ring-emerald-200";
    if (status === "pending")
      return "bg-amber-50 text-amber-800 ring-amber-200";
    if (status === "rejected")
      return "bg-red-50 text-red-800 ring-red-200";
    return "bg-slate-100 text-slate-600 ring-slate-200";
  }

  function statusLabel(status?: string) {
    if (!status) return "NOT SUBMITTED";
    return status.replaceAll("_", " ").toUpperCase();
  }

  function navigateToSection(section: string) {
    setActiveSection(section);
    setMobileMenuOpen(false);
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

  const stats = [
    {
      label: "Buildings",
      value: properties.length,
      detail: "Your listed properties",
      icon: "⌂",
      accent: "bg-emerald-50 text-emerald-800",
    },
    {
      label: "Total units",
      value: totalUnits,
      detail: "Across all buildings",
      icon: "▦",
      accent: "bg-blue-50 text-blue-700",
    },
    {
      label: "Vacant units",
      value: vacantUnits,
      detail: "Available for tenants",
      icon: "✓",
      accent: "bg-green-50 text-green-700",
    },
    {
      label: "Occupied / booked",
      value: occupiedUnits + bookedUnits,
      detail: "Currently unavailable",
      icon: "⌑",
      accent: "bg-amber-50 text-amber-700",
    },
  ];

  function SidebarContent() {
    return (
      <>
        <div className="flex items-center gap-3 px-5 py-7">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B7E36B] text-2xl font-black text-[#102D23] shadow-lg shadow-black/10">
            V
          </div>
          <div>
            <p className="text-lg font-black tracking-tight text-white">
              VACANT<span className="text-[#B7E36B]"> RENTALS</span>
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200/60">
              Landlord workspace
            </p>
          </div>
        </div>

        <div className="mx-5 mb-6 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-sm font-black text-white">
              {(fullName || "L").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {fullName || "Landlord"}
              </p>
              <p className="truncate text-[11px] text-emerald-100/60">
                {userEmail}
              </p>
            </div>
            <span className="h-2 w-2 rounded-full bg-[#B7E36B]" />
          </div>
        </div>

        <div className="px-5">
          <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-100/40">
            Workspace
          </p>

          <div className="space-y-1">
            {navigation.map((item) => {
              const active =
                activeSection === item.section ||
                (item.section === "buildings" &&
                  activeSection === "units");

              if (item.section === "add") {
                return (
                  <Link
                    key={item.section}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-[#B7E36B] transition hover:bg-white/10"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B7E36B]/15 text-xl">
                      {item.icon}
                    </span>
                    {item.label}
                    <span className="ml-auto text-lg">↗</span>
                  </Link>
                );
              }

              return (
                <a
                  key={item.section}
                  href={item.href}
                  onClick={() => navigateToSection(item.section)}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                    active
                      ? "bg-[#B7E36B] text-[#102D23] shadow-lg shadow-black/10"
                      : "text-emerald-50/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg ${
                      active ? "bg-black/5" : "bg-white/[0.07]"
                    }`}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                  {active && (
                    <span className="ml-auto text-xs font-black">●</span>
                  )}
                </a>
              );
            })}
          </div>
        </div>

        <div className="mx-5 my-6 border-t border-white/10" />

        <div className="px-5">
          <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-100/40">
            Account
          </p>

          <Link
            href="/profile"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-emerald-50/75 transition hover:bg-white/10 hover:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.07]">
              ⚙
            </span>
            My Profile
          </Link>

          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-emerald-50/75 transition hover:bg-white/10 hover:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.07]">
              ↗
            </span>
            Visit website
          </Link>
        </div>

        <div className="mt-auto p-5">
          <div className="mb-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-800 to-[#0B3828] p-4">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lg text-[#B7E36B]">
              ✦
            </div>
            <p className="text-sm font-extrabold text-white">
              Grow your rental business
            </p>
            <p className="mt-1 text-xs leading-5 text-emerald-100/60">
              Keep your listings updated and showcase your properties with
              quality photos.
            </p>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-red-200 transition hover:bg-red-500/10 hover:text-red-100"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-400/10">
              ↪
            </span>
            Sign out
          </button>

          <p className="mt-5 px-3 text-[10px] text-emerald-100/30">
            © {currentYear ?? ""} VACANT RENTALS
          </p>
        </div>
      </>
    );
  }

  return (
    <main className="min-h-screen bg-[#F4F7F5] text-slate-900">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] flex-col overflow-y-auto bg-[#102D23] shadow-2xl shadow-emerald-950/10 lg:flex">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[285px] max-w-[85vw] flex-col overflow-y-auto bg-[#102D23] shadow-2xl animate-[slideIn_.25s_ease-out]">
            <div className="absolute right-3 top-5 z-10">
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main workspace */}
      <div className="min-h-screen lg:pl-[270px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="flex h-[72px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-9">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-xl text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-800 lg:hidden"
                aria-label="Open navigation"
              >
                ☰
              </button>

              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  Landlord dashboard
                </p>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Manage your properties in one place
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/rentals"
                className="hidden items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 sm:flex"
              >
                <span>⌕</span> Browse rentals
              </Link>

              <Link
                href="/profile"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-emerald-100 bg-emerald-50 text-sm font-black text-emerald-800 transition hover:border-emerald-300"
                title="My profile"
              >
                {(fullName || "L").charAt(0).toUpperCase()}
              </Link>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
          {/* Error and success messages */}
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-white p-4 text-sm text-red-800 shadow-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-50 font-black">
                !
              </span>
              <div className="min-w-0 pt-1">
                <p className="font-bold">Something needs your attention</p>
                <p className="mt-1 leading-6">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setError("")}
                className="ml-auto rounded-lg px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          )}

          {notice && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-white p-4 text-sm text-emerald-800 shadow-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 font-black">
                ✓
              </span>
              <div className="min-w-0 pt-1">
                <p className="font-bold">Update successful</p>
                <p className="mt-1 leading-6">{notice}</p>
              </div>
              <button
                type="button"
                onClick={() => setNotice("")}
                className="ml-auto rounded-lg px-2 py-1 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"
                aria-label="Dismiss notification"
              >
                ✕
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="h-[280px] animate-pulse rounded-[2rem] bg-slate-200" />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-36 animate-pulse rounded-3xl bg-white shadow-sm"
                  />
                ))}
              </div>
              <div className="h-72 animate-pulse rounded-3xl bg-white shadow-sm" />
            </div>
          ) : (
            <>
              {/* Photographic welcome banner */}
              <section
                id="overview"
                className="group relative mb-8 min-h-[300px] scroll-mt-24 overflow-hidden rounded-[2rem] bg-[#102D23] shadow-xl shadow-emerald-950/10 sm:min-h-[340px]"
              >
                <img
                  src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85"
                  alt="Beautiful modern residential property"
                  className="absolute inset-0 h-full w-full object-cover transition duration-1000 group-hover:scale-[1.03]"
                />

                <div className="absolute inset-0 bg-gradient-to-r from-[#071D14]/95 via-[#0B3022]/80 to-[#102D23]/20" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071D14]/50 to-transparent" />

                <div className="relative flex min-h-[300px] flex-col justify-between gap-8 p-6 sm:min-h-[340px] sm:p-10 lg:p-12">
                  <div>
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D5F69D] backdrop-blur-md">
                      <span className="h-2 w-2 rounded-full bg-[#B7E36B]" />
                      Your landlord workspace
                    </div>

                    <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                      Welcome back,
                      <span className="block text-[#C5EF86]">
                        {fullName || "Landlord"}.
                      </span>
                    </h1>

                    <p className="mt-4 max-w-xl text-sm leading-7 text-white/80 sm:text-base">
                      Your properties, your progress, your business. Everything
                      you need to manage your rentals in one place.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/add-property"
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B7E36B] px-6 py-4 text-sm font-extrabold text-[#102D23] shadow-xl transition hover:-translate-y-1 hover:bg-[#CBF28D]"
                    >
                      <span className="text-xl">+</span>
                      Add a building
                    </Link>

                    <Link
                      href="/profile"
                      className="inline-flex items-center justify-center rounded-2xl border border-white/30 bg-white/10 px-6 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                    >
                      Edit profile
                    </Link>
                  </div>
                </div>
              </section>

              {/* Portfolio statistics */}
              <section className="mb-10">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                      Your portfolio
                    </p>
                    <h2 className="mt-1.5 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                      Property overview
                    </h2>
                  </div>
                  <p className="text-xs font-medium text-slate-400">
                    A quick look at your rental business
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl sm:p-6"
                    >
                      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-slate-50 transition group-hover:scale-125" />
                      <div className="relative flex items-start justify-between">
                        <div>
                          <p className="text-sm font-bold text-slate-500">
                            {stat.label}
                          </p>
                          <p className="mt-4 text-4xl font-black text-slate-950">
                            {stat.value}
                          </p>
                        </div>
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl font-black ${stat.accent}`}
                        >
                          {stat.icon}
                        </div>
                      </div>
                      <p className="relative mt-4 text-xs font-medium text-slate-400">
                        {stat.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Buildings section */}
              <section id="buildings" className="mb-12 scroll-mt-24">
                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                      Property management
                    </p>
                    <h2 className="mt-1.5 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                      My buildings
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Your properties, their units and availability.
                    </p>
                  </div>

                  <Link
                    href="/add-property"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#102D23] px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
                  >
                    <span className="text-lg">+</span>
                    Add building
                  </Link>
                </div>

                {properties.length === 0 ? (
                  <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="grid md:grid-cols-2">
                      <div className="flex flex-col justify-center p-7 sm:p-10">
                        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-800">
                          ⌂
                        </span>
                        <h3 className="text-2xl font-black text-slate-950">
                          Your next property starts here.
                        </h3>
                        <p className="mt-3 max-w-md text-sm leading-7 text-slate-500">
                          You have not listed any buildings yet. Add your first
                          property and start showcasing your available rental
                          units to house hunters.
                        </p>
                        <Link
                          href="/add-property"
                          className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-emerald-950"
                        >
                          Add your first building <span>→</span>
                        </Link>
                      </div>

                      <div className="relative min-h-[250px] overflow-hidden bg-emerald-950">
                        <img
                          src="https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85"
                          alt="Modern residential home"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/50 to-transparent" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-6 xl:grid-cols-2">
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

                      return (
                        <article
                          key={property.id}
                          className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"
                        >
                          {/* Property image */}
                          <div className="relative h-56 overflow-hidden bg-gradient-to-br from-[#102D23] via-[#176348] to-[#087F5B] sm:h-64">
                            {property.coverImage ? (
                              <img
                                src={property.coverImage}
                                alt={`${property.title} property`}
                                className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                              />
                            ) : (
                              <>
                                <img
                                  src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80"
                                  alt="Modern residential building"
                                  className="h-full w-full object-cover opacity-65 transition duration-700 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-[#102D23]/35">
                                  <span className="rounded-full border border-white/30 bg-black/30 px-4 py-2 text-xs font-bold text-white backdrop-blur-md">
                                    Add your property photos
                                  </span>
                                </div>
                              </>
                            )}

                            <div className="absolute inset-0 bg-gradient-to-t from-[#071B13]/90 via-[#071B13]/10 to-transparent" />

                            <div className="absolute left-5 top-5">
                              <span className="rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                                Your building
                              </span>
                            </div>

                            <div className="absolute right-5 top-5">
                              <span
                                className={`inline-flex items-center rounded-full px-3 py-2 text-[10px] font-extrabold tracking-wide shadow-lg ring-1 ${statusStyle(
                                  property.verification_status
                                )}`}
                              >
                                {statusLabel(property.verification_status)}
                              </span>
                            </div>

                            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-200">
                                Added{" "}
                                {new Date(property.created_at).toLocaleDateString(
                                  "en-KE",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )}
                              </p>

                              <h3 className="break-words text-2xl font-black tracking-tight text-white sm:text-3xl">
                                {property.title}
                              </h3>

                              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-white/85">
                                <span>⌖</span>
                                {property.estate
                                  ? `${property.estate}, `
                                  : ""}
                                {property.town}
                                {property.county ? `, ${property.county}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="p-5 sm:p-6">
                            {property.address && (
                              <p className="mb-5 text-xs leading-5 text-slate-400">
                                {property.address}
                              </p>
                            )}

                            {verification?.admin_note && (
                              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
                                <p className="font-extrabold">
                                  Verification feedback
                                </p>
                                <p className="mt-1 leading-6">
                                  {verification.admin_note}
                                </p>
                              </div>
                            )}

                            {/* Unit statistics */}
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                                <p className="text-[11px] font-bold text-slate-500">
                                  Total units
                                </p>
                                <p className="mt-2 text-2xl font-black text-slate-900">
                                  {buildingUnits.length}
                                </p>
                              </div>

                              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3.5">
                                <p className="text-[11px] font-bold text-emerald-700">
                                  Vacant
                                </p>
                                <p className="mt-2 text-2xl font-black text-emerald-800">
                                  {vacant}
                                </p>
                              </div>

                              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3.5">
                                <p className="text-[11px] font-bold text-blue-700">
                                  Occupied
                                </p>
                                <p className="mt-2 text-2xl font-black text-blue-800">
                                  {occupied}
                                </p>
                              </div>

                              <div className="rounded-2xl border border-amber-100 bg-amber-50 p-3.5">
                                <p className="text-[11px] font-bold text-amber-700">
                                  Booked
                                </p>
                                <p className="mt-2 text-2xl font-black text-amber-800">
                                  {booked}
                                </p>
                              </div>
                            </div>

                            {/* Availability */}
                            {buildingUnits.length > 0 && (
                              <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                                <div className="mb-3 flex items-center justify-between text-xs">
                                  <span className="font-extrabold text-slate-700">
                                    Unit availability
                                  </span>
                                  <span className="font-bold text-emerald-700">
                                    {Math.round(
                                      (vacant / buildingUnits.length) * 100
                                    )}
                                    % vacant
                                  </span>
                                </div>

                                <div className="flex h-3 overflow-hidden rounded-full bg-slate-200">
                                  {vacant > 0 && (
                                    <div
                                      className="bg-emerald-500"
                                      style={{
                                        width: `${
                                          (vacant / buildingUnits.length) * 100
                                        }%`,
                                      }}
                                    />
                                  )}
                                  {occupied > 0 && (
                                    <div
                                      className="bg-blue-500"
                                      style={{
                                        width: `${
                                          (occupied / buildingUnits.length) *
                                          100
                                        }%`,
                                      }}
                                    />
                                  )}
                                  {booked > 0 && (
                                    <div
                                      className="bg-amber-400"
                                      style={{
                                        width: `${
                                          (booked / buildingUnits.length) * 100
                                        }%`,
                                      }}
                                    />
                                  )}
                                </div>

                                <div className="mt-3 flex flex-wrap gap-4 text-[10px] font-bold text-slate-500">
                                  <span className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                    Vacant
                                  </span>
                                  <span className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                                    Occupied
                                  </span>
                                  <span className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                                    Booked
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Unit types */}
                            <div className="mt-6">
                              <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                                Unit types
                              </p>

                              <div className="flex flex-wrap gap-2">
                                {propertyTypesFor(buildingUnits).map(
                                  ([type, count]) => (
                                    <span
                                      key={type}
                                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm"
                                    >
                                      {type}
                                      <span className="ml-2 font-black text-emerald-700">
                                        {count}
                                      </span>
                                    </span>
                                  )
                                )}

                                {buildingUnits.length === 0 && (
                                  <p className="text-sm leading-6 text-slate-400">
                                    No units added yet. Add units to make this
                                    building available to house hunters.
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Property verification */}
                            {property.verification_status !== "verified" &&
                              verification?.status !== "pending" &&
                              verification?.status !== "verified" && (
                                <div className="mt-6 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5">
                                  <p className="text-sm font-extrabold text-emerald-950">
                                    Get this building verified
                                  </p>
                                  <p className="mt-1 text-xs leading-5 text-emerald-800">
                                    Submit this property for review to help
                                    tenants identify trusted listings.
                                  </p>

                                  <textarea
                                    rows={2}
                                    value={propertyNotes[property.id] || ""}
                                    onChange={(e) =>
                                      setPropertyNotes((previous) => ({
                                        ...previous,
                                        [property.id]: e.target.value,
                                      }))
                                    }
                                    className="mt-4 w-full rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                                    placeholder="Additional information (optional)"
                                  />

                                  <button
                                    type="button"
                                    disabled={submitting === property.id}
                                    onClick={() =>
                                      submitPropertyVerification(property.id)
                                    }
                                    className="mt-3 w-full rounded-xl bg-emerald-800 px-4 py-3.5 text-sm font-extrabold text-white transition hover:bg-emerald-950 disabled:opacity-50"
                                  >
                                    {submitting === property.id
                                      ? "Submitting..."
                                      : "Request property verification"}
                                  </button>
                                </div>
                              )}

                            {verification?.status === "pending" && (
                              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                                <p className="font-extrabold">
                                  Verification under review
                                </p>
                                <p className="mt-1 text-xs leading-5">
                                  Your property verification request is
                                  awaiting administrator review.
                                </p>
                              </div>
                            )}

                            {verification?.status === "verified" && (
                              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
                                <span>✓</span>
                                This property is verified.
                              </div>
                            )}

                            {/* Building actions */}
                            <div className="mt-7 grid gap-3 sm:grid-cols-2">
                              <Link
                                href={`/manage-units/${property.id}`}
                                className="flex items-center justify-center gap-2 rounded-2xl bg-[#087F5B] px-4 py-4 text-center text-sm font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:bg-[#075C46]"
                              >
                                Manage units <span>→</span>
                              </Link>

                              <Link
                                href={`/add-property/${property.id}`}
                                className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-4 text-center text-sm font-extrabold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                              >
                                Edit building
                              </Link>

                              <button
                                type="button"
                                disabled={Boolean(deletingPropertyId)}
                                onClick={() => setPropertyToDelete(property)}
                                className="flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50/50 px-4 py-3.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50 sm:col-span-2"
                              >
                                Delete building
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Landlord verification */}
              <section
                id="verification"
                className="mb-10 scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-white to-emerald-50/50 p-5 sm:flex-row sm:items-center sm:p-7">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-xl text-emerald-800">
                        ◈
                      </span>
                      <div>
                        <h2 className="text-lg font-black text-slate-950 sm:text-xl">
                          Landlord verification
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          Build confidence with potential tenants.
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 max-w-xl text-sm leading-6 text-slate-500">
                      Verify your identity to help house hunters feel more
                      confident when dealing with your listings.
                    </p>
                  </div>

                  <span
                    className={`inline-flex w-fit items-center rounded-full px-4 py-2 text-[11px] font-extrabold ring-1 ${statusStyle(
                      landlordVerification?.status
                    )}`}
                  >
                    {statusLabel(landlordVerification?.status)}
                  </span>
                </div>

                <div className="p-5 sm:p-7">
                  {landlordVerification?.admin_note && (
                    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
                      <p className="font-extrabold">Administrator feedback</p>
                      <p className="mt-1 leading-6">
                        {landlordVerification.admin_note}
                      </p>
                    </div>
                  )}

                  {!landlordVerification ||
                  landlordVerification.status === "rejected" ? (
                    <form
                      onSubmit={submitLandlordVerification}
                      className="grid gap-5 md:grid-cols-2"
                    >
                      <div>
                        <label className="mb-2 block text-sm font-bold text-slate-700">
                          Full name
                        </label>
                        <input
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          required
                          className={inputClass}
                          placeholder="Enter your full name"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-bold text-slate-700">
                          Phone number
                        </label>
                        <input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                          className={inputClass}
                          placeholder="07XXXXXXXX"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="mb-2 block text-sm font-bold text-slate-700">
                          Additional information (optional)
                        </label>
                        <textarea
                          value={landlordNotes}
                          onChange={(e) => setLandlordNotes(e.target.value)}
                          rows={3}
                          maxLength={1000}
                          className={inputClass}
                          placeholder="Tell us how you manage your rental properties."
                        />
                      </div>

                      <div className="md:col-span-2">
                        <button
                          disabled={submitting === "landlord"}
                          className="w-full rounded-2xl bg-[#087F5B] px-6 py-4 text-sm font-extrabold text-white shadow-lg transition hover:bg-[#075C46] disabled:opacity-50 sm:w-auto"
                        >
                          {submitting === "landlord"
                            ? "Submitting request..."
                            : "Submit verification request"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-start gap-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-lg text-emerald-800">
                        {landlordVerification.status === "verified"
                          ? "✓"
                          : "◷"}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {landlordVerification.status === "verified"
                            ? "Your landlord account is verified."
                            : "Your verification request is being reviewed."}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-500">
                          {landlordVerification.status === "verified"
                            ? "Your verified status helps tenants recognise your account."
                            : "We will update your verification status after the review."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {/* Workspace footer */}
          <footer className="mt-10 border-t border-slate-200 py-7">
            <div className="flex flex-col justify-between gap-3 text-xs text-slate-400 sm:flex-row sm:items-center">
              <p>
                © {currentYear ?? ""} VACANT RENTALS. Find a place to
                call home.
              </p>
              <div className="flex gap-5">
                <Link
                  href="/rentals"
                  className="transition hover:text-emerald-700"
                >
                  Browse homes
                </Link>
                <Link
                  href="/profile"
                  className="transition hover:text-emerald-700"
                >
                  Account settings
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      {propertyToDelete && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deletingPropertyId) {
              setPropertyToDelete(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-md overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-2xl"
          >
            <div className="bg-gradient-to-br from-red-50 to-white px-6 pb-5 pt-7">
              <div className="flex items-start justify-between">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-2xl text-red-600">
                  !
                </div>
                <button
                  type="button"
                  disabled={Boolean(deletingPropertyId)}
                  onClick={() => setPropertyToDelete(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white hover:text-slate-700"
                  aria-label="Close dialog"
                >
                  ✕
                </button>
              </div>

              <h2
                id="delete-dialog-title"
                className="mt-5 text-2xl font-black tracking-tight text-slate-950"
              >
                Delete this building?
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                You are about to permanently delete:
              </p>

              <div className="mt-4 rounded-2xl border border-red-100 bg-white p-4">
                <p className="break-words font-extrabold text-slate-900">
                  {propertyToDelete.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {propertyToDelete.town}, {propertyToDelete.county}
                </p>
              </div>
            </div>

            <div className="px-6 pb-6 pt-3">
              <div className="rounded-2xl bg-red-50 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-red-700">
                  Important
                </p>
                <p className="mt-2 text-sm leading-6 text-red-800">
                  This action cannot be undone. The building and its associated
                  units, verification records, reports and reviews may be
                  permanently deleted.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={Boolean(deletingPropertyId)}
                  onClick={() => setPropertyToDelete(null)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-extrabold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Keep building
                </button>

                <button
                  type="button"
                  disabled={Boolean(deletingPropertyId)}
                  onClick={deleteProperty}
                  className="rounded-2xl bg-red-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-red-700 disabled:opacity-60"
                >
                  {deletingPropertyId ? "Deleting..." : "Yes, delete it"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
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
