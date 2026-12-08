"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Home,
  ShoppingBag,
  ArrowRight,
  Edit3,
  Plus,
  Camera,
  X,
  Loader2,
} from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { CinematicFooter } from "@/components/ui/motion-footer";
import { useCart } from "@/context/CartContext";
import { authClient } from "@/lib/auth-client";
import { fetchApi } from "@/lib/api";
import { UserProfile, UserAddress } from "@/types/profile";

export function ProfileClient() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  
  const [profile, setProfile] = useState<UserProfile>({
    id: "",
    name: "Customer",
    email: "",
    phoneNumber: "Not provided",
    avatarUrl: "",
    address: {
      id: "addr-01",
      title: "Delivery Address",
      isDefault: true,
      addressLine: "No address added yet",
      landmark: "",
      city: "",
      state: "",
      pincode: "",
      tag: "home",
    },
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Modal states for interactive editing
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  // Form states for profile
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phoneNumber: "",
  });

  // Form states for address
  const [addressForm, setAddressForm] = useState<UserAddress>({
    id: "addr-01",
    title: "Delivery Address",
    isDefault: true,
    addressLine: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    tag: "home",
  });

  // feedback goes through the shared popup stack
  const { showToast } = useCart();

  // Fetch real profile from session and /api/me
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!session?.user) {
        if (!sessionLoading) {
          setIsLoading(false);
        }
        return;
      }

      const userName = session.user.name || "Customer";
      const userEmail = session.user.email || "";
      const userImage = session.user.image || "";

      try {
        const res = await fetchApi<{ ok: boolean; user: any }>("/api/me");
        if (active && res && res.user) {
          const u = res.user;
          let parsedAddress: Partial<UserAddress> = {};
          if (u.address) {
            try {
              parsedAddress = JSON.parse(u.address);
            } catch {
              parsedAddress = { addressLine: u.address };
            }
          }

          setProfile({
            id: u.id,
            name: u.name || userName,
            email: u.email || userEmail,
            phoneNumber: u.phone || "Not provided",
            avatarUrl: u.image || userImage,
            address: {
              id: parsedAddress.id || "addr-01",
              title: parsedAddress.title || "Delivery Address",
              isDefault: parsedAddress.isDefault ?? true,
              addressLine: parsedAddress.addressLine || (u.address ? u.address : "No address added yet"),
              landmark: parsedAddress.landmark || "",
              city: parsedAddress.city || "",
              state: parsedAddress.state || "",
              pincode: parsedAddress.pincode || "",
              tag: parsedAddress.tag || "home",
            },
          });
        }
      } catch {
        // Fallback to session details
        if (active) {
          setProfile((prev) => ({
            ...prev,
            id: session.user.id,
            name: userName,
            email: userEmail,
            avatarUrl: userImage,
          }));
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [session, sessionLoading]);

  const handleOpenEditProfile = () => {
    setProfileForm({
      name: profile.name,
      email: profile.email,
      phoneNumber: profile.phoneNumber === "Not provided" ? "" : profile.phoneNumber,
    });
    setIsEditProfileOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      await fetchApi("/api/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: profileForm.name,
          phone: profileForm.phoneNumber,
        }),
      });

      setProfile((prev) => ({
        ...prev,
        name: profileForm.name,
        phoneNumber: profileForm.phoneNumber || "Not provided",
      }));
      setIsEditProfileOpen(false);
      showToast("Profile details updated successfully!");
    } catch {
      showToast("Failed to save profile changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenAddAddress = () => {
    setIsEditingAddress(false);
    setAddressForm({
      id: "addr-" + Date.now(),
      title: "Home",
      isDefault: true,
      addressLine: "",
      landmark: "",
      city: "",
      state: "",
      pincode: "",
      tag: "home",
    });
    setIsAddressModalOpen(true);
  };

  const handleOpenEditAddress = () => {
    setIsEditingAddress(true);
    setAddressForm({
      ...profile.address,
      addressLine: profile.address.addressLine === "No address added yet" ? "" : profile.address.addressLine,
    });
    setIsAddressModalOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const addressJson = JSON.stringify(addressForm);
      await fetchApi("/api/me", {
        method: "PATCH",
        body: JSON.stringify({
          address: addressJson,
        }),
      });

      setProfile((prev) => ({
        ...prev,
        address: { ...addressForm },
      }));
      setIsAddressModalOpen(false);
      showToast(
        isEditingAddress
          ? "Address updated successfully!"
          : "New address added successfully!"
      );
    } catch {
      showToast("Failed to save address. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const hasAddress =
    Boolean(profile.address.addressLine) && profile.address.addressLine !== "No address added yet";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-20 sm:pb-28">
        {/* Header — same voice as the landing sections */}
        <header className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            Your account
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
            My <span className="text-[#215E3F] font-serif italic font-medium tracking-normal">Profile</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-500">
            Your details, delivery address and orders in one place.
          </p>
        </header>

        {/* Top profile card: dark green with a soft sage spotlight that follows the pointer */}
        <SpotlightCard
          theme="dark"
          spotlightColor="#CFE3D3"
          intensity={0.14}
          spotlightSize={320}
          softness={0.85}
          borderGlow={0.45}
          proximity={100}
          smoothing={0.3}
          grain={0.15}
          className="mb-6 lg:mb-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-[#FAF7F2]"
          style={
            {
              "--spotlight-card-surface": "#173D2C",
              "--spotlight-card-border": "rgba(250, 247, 242, 0.1)",
              "--spotlight-card-shadow": "0 24px 50px -28px rgba(14, 38, 25, 0.7)",
              borderRadius: "2rem",
            } as React.CSSProperties
          }
        >
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            {/* Avatar Container with camera badge button */}
            <div className="relative">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#24503B] overflow-hidden ring-4 ring-[#FAF7F2]/10 flex items-center justify-center">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-extrabold text-[#CFE3D3]">
                    {profile.name.charAt(0)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => showToast("Avatar photo upload will connect to cloud storage.")}
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#FAF7F2] shadow-sm flex items-center justify-center text-[#173D2C] hover:bg-white transition cursor-pointer"
                title="Change Photo"
                aria-label="Change Profile Photo"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            {/* User Name & Email */}
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-widest text-[#A9C2B1] mb-1">
                Welcome back
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl leading-tight">
                {profile.name}
              </h2>
              <p className="text-sm text-[#A9C2B1] mt-1">
                {profile.email}
              </p>
            </div>
          </div>

          {/* Edit Profile Action Button */}
          <button
            onClick={handleOpenEditProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#FAF7F2]/20 bg-[#FAF7F2]/[0.06] text-[#FAF7F2] font-semibold text-xs sm:text-sm transition-colors hover:bg-[#FAF7F2]/[0.12] hover:border-[#FAF7F2]/35 cursor-pointer shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Profile</span>
          </button>
        </SpotlightCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
          {/* Personal information */}
          <section className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-2xl text-stone-900">Personal information</h3>
                <p className="text-sm text-stone-500 mt-1">Your basic account details.</p>
              </div>
              <button
                onClick={handleOpenEditProfile}
                className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-[#1E4D38] transition-colors hover:bg-[#FAF7F2] cursor-pointer"
              >
                Edit
              </button>
            </div>

            <ul className="mt-6 space-y-3">
              {[
                { Icon: User, label: "Full name", value: profile.name },
                { Icon: Mail, label: "Email", value: profile.email },
                { Icon: Phone, label: "Phone", value: profile.phoneNumber },
              ].map(({ Icon, label, value }) => {
                const missing = !value || value === "Not provided";
                return (
                  <li key={label} className="flex items-center gap-4 rounded-2xl bg-[#FAF7F2] p-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E3EDE3] text-[#1E4D38]">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[11px] font-bold uppercase tracking-widest text-stone-400">{label}</span>
                      {missing ? (
                        <button
                          onClick={handleOpenEditProfile}
                          className="mt-0.5 text-sm font-medium text-stone-400 transition-colors hover:text-[#1E4D38] cursor-pointer"
                        >
                          Not added yet · <span className="underline underline-offset-2">add</span>
                        </button>
                      ) : (
                        <span className="mt-0.5 block truncate text-sm sm:text-base font-semibold text-stone-800">{value}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="space-y-6 lg:space-y-8">
            {/* Address */}
            <section className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-serif text-2xl text-stone-900">Delivery address</h3>
                  <p className="text-sm text-stone-500 mt-1">Where we bring your groceries.</p>
                </div>
                {hasAddress && (
                  <button
                    onClick={handleOpenAddAddress}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-[#1E4D38] hover:text-[#1E4D38] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New
                  </button>
                )}
              </div>

              {hasAddress ? (
                <div className="mt-6 flex items-start gap-4 rounded-2xl bg-[#FAF7F2] p-4 sm:p-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E3EDE3] text-[#1E4D38]">
                    <Home className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-stone-900">{profile.address.title}</span>
                      {profile.address.isDefault && (
                        <span className="rounded-full bg-[#E3EDE3] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1E4D38]">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-stone-700">{profile.address.addressLine}</p>
                    {profile.address.landmark && <p className="text-stone-500">{profile.address.landmark}</p>}
                    {(profile.address.city || profile.address.state || profile.address.pincode) && (
                      <p className="text-stone-500">
                        {[profile.address.city, profile.address.state].filter(Boolean).join(", ")}
                        {profile.address.pincode && ` – ${profile.address.pincode}`}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={handleOpenEditAddress}
                    className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-[#1E4D38] transition-colors hover:bg-[#F3EEE5] cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ) : (
                <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-stone-300 bg-[#FAF7F2]/60 px-6 py-8 text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#E3EDE3] text-[#1E4D38]">
                    <Home className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-stone-800">No address saved yet</p>
                  <p className="mt-1 text-xs text-stone-500">Add one now and checkout gets quicker.</p>
                  <button
                    onClick={handleOpenAddAddress}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1E4D38] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#163C2B] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add address
                  </button>
                </div>
              )}
            </section>

            {/* Orders */}
            <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#FAF7F2] text-[#1E4D38]">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-serif text-2xl text-stone-900">Your orders</h3>
                  <p className="text-sm text-stone-500 mt-0.5">Track deliveries and reorder favourites.</p>
                </div>
              </div>
              <Link
                href="/orders"
                className="group inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-[#1E4D38] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(30,77,56,0.7)] transition-colors hover:bg-[#163C2B]"
              >
                Order history
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </section>
          </div>
        </div>
      </main>

      <CinematicFooter />

      {/* Edit Profile Modal */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-900/30 backdrop-blur-xs"
            onClick={() => setIsEditProfileOpen(false)}
          />
          <div className="relative bg-[#FAF7F2] border border-stone-200/70 rounded-[2rem] p-6 sm:p-8 max-w-md w-full shadow-2xl z-10 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-stone-900">
                Edit your details
              </h3>
              <button
                onClick={() => setIsEditProfileOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-[#F3EEE5] transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, email: e.target.value })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.phoneNumber}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      phoneNumber: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="flex-1 py-2.5 rounded-full border border-stone-300 text-sm font-semibold text-stone-700 hover:border-stone-400 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 rounded-full bg-[#1E4D38] hover:bg-[#163C2B] disabled:opacity-60 text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-900/30 backdrop-blur-xs"
            onClick={() => setIsAddressModalOpen(false)}
          />
          <div className="relative bg-[#FAF7F2] border border-stone-200/70 rounded-[2rem] p-6 sm:p-8 max-w-lg w-full shadow-2xl z-10 space-y-5 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-stone-900">
                {isEditingAddress ? "Edit address" : "Add an address"}
              </h3>
              <button
                onClick={() => setIsAddressModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-[#F3EEE5] transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                  Address Label
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hostel Address, Home, Office"
                  value={addressForm.title}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, title: e.target.value })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                  Street / Block / Room
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TT Block, Room 307"
                  value={addressForm.addressLine}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      addressLine: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                  Area / Campus / Landmark
                </label>
                <input
                  type="text"
                  placeholder="e.g. VIT Vellore, Katpadi"
                  value={addressForm.landmark || ""}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      landmark: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Vellore"
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, city: e.target.value })
                    }
                    className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                    State
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Tamil Nadu"
                    value={addressForm.state}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, state: e.target.value })
                    }
                    className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="632014"
                    value={addressForm.pincode}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        pincode: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="defaultAddressCheck"
                  checked={addressForm.isDefault}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      isDefault: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded text-[#1E4D38] focus:ring-[#1E4D38] cursor-pointer accent-[#1E4D38]"
                />
                <label
                  htmlFor="defaultAddressCheck"
                  className="text-xs font-medium text-stone-700 cursor-pointer"
                >
                  Set as default delivery address
                </label>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="flex-1 py-2.5 rounded-full border border-stone-300 text-sm font-semibold text-stone-700 hover:border-stone-400 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 rounded-full bg-[#1E4D38] hover:bg-[#163C2B] disabled:opacity-60 text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Address</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
