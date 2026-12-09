"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  ShieldCheck,
  Truck,
  Home,
  Building,
  CreditCard,
  Banknote,
  Smartphone,
  Edit2,
  Plus,
  ArrowRight,
  ArrowLeft,
  ShoppingBag,
  Lock,
} from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { useCart, ShippingAddress } from "@/context/CartContext";
import { formatINR } from "@/lib/format";
import { fetchApi } from "@/lib/api";

type CheckoutStep = "delivery" | "payment" | "review";
type PaymentMethod = "upi" | "card" | "netbanking" | "cod";

/** address fields in form order, with the words used in "please check your …" */
const FIELD_LABELS = {
  fullName: "name",
  phoneNumber: "phone number",
  addressLine: "street address",
  city: "city",
  state: "state",
  pincode: "pincode",
} as const;

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    totalCount,
    subtotal,
    deliveryFee,
    finalTotal,
    createOrder,
    showToast,
  } = useCart();

  // Current Step
  const [currentStep, setCurrentStep] = useState<CheckoutStep>("delivery");

  // Address Mode: "saved" | "new"
  const [addressMode, setAddressMode] = useState<"saved" | "new">("saved");
  const [isEditingSavedAddress, setIsEditingSavedAddress] = useState(false);

  // Address Data
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: "",
    phoneNumber: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
    addressType: "home",
  });

  // Prefill the delivery address from the customer's saved profile in the DB
  useEffect(() => {
    let active = true;
    fetchApi<{ user: { name?: string; phone?: string; address?: string } }>("/api/me")
      .then(({ user }) => {
        if (!active) return;
        let saved: Partial<ShippingAddress> & { tag?: ShippingAddress["addressType"] } = {};
        if (user.address) {
          try {
            saved = JSON.parse(user.address);
          } catch {
            saved = { addressLine: user.address };
          }
        }
        setAddress({
          fullName: user.name ?? "",
          phoneNumber: user.phone ?? "",
          addressLine: saved.addressLine ?? "",
          city: saved.city ?? "",
          state: saved.state ?? "",
          pincode: saved.pincode ?? "",
          addressType: saved.tag ?? saved.addressType ?? "home",
        });
        if (!saved.addressLine) setAddressMode("new");
      })
      .catch(() => active && setAddressMode("new"));
    return () => {
      active = false;
    };
  }, []);

  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<keyof ShippingAddress, string>>
  >({});

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [upiId, setUpiId] = useState("");

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);

  // Validate Address Form
  const validateAddress = (): boolean => {
    const errors: Partial<Record<keyof ShippingAddress, string>> = {};

    if (!address.fullName.trim()) {
      errors.fullName = "Full name is required";
    }
    if (!address.phoneNumber.trim()) {
      errors.phoneNumber = "Phone number is required";
    } else if (!/^\d{10}$/.test(address.phoneNumber.replace(/\D/g, ""))) {
      errors.phoneNumber = "Enter a valid 10-digit mobile number";
    }
    if (!address.addressLine.trim()) {
      errors.addressLine = "Street address is required";
    }
    if (!address.city.trim()) {
      errors.city = "City is required";
    }
    if (!address.state.trim()) {
      errors.state = "State is required";
    }
    if (!address.pincode.trim()) {
      errors.pincode = "Postal code is required";
    } else if (!/^\d{6}$/.test(address.pincode.replace(/\s/g, ""))) {
      errors.pincode = "Enter a valid 6-digit postal code";
    }

    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Validate, and when something is missing make it visible: open the form
   * (it is hidden while "Use saved address" is chosen), say what is wrong,
   * and bring the first problem field into view.
   */
  const ensureAddress = (): boolean => {
    if (validateAddress()) return true;
    const missing = (Object.keys(FIELD_LABELS) as (keyof typeof FIELD_LABELS)[]).filter((k) => {
      const v = String(address[k] ?? "").trim();
      if (!v) return true;
      if (k === "phoneNumber") return !/^\d{10}$/.test(v.replace(/\D/g, ""));
      if (k === "pincode") return !/^\d{6}$/.test(v.replace(/\s/g, ""));
      return false;
    });
    if (addressMode === "saved") setIsEditingSavedAddress(true);
    showToast(
      missing.length
        ? `Please check your ${missing.map((k) => FIELD_LABELS[k]).join(", ")}`
        : "Please complete your delivery address"
    );
    // wait for the form to render, then jump to the first problem
    setTimeout(() => {
      const el = missing[0] && document.querySelector<HTMLInputElement>(`[data-field="${missing[0]}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus({ preventScroll: true });
      }
    }, 50);
    return false;
  };

  const handleContinueFromDelivery = () => {
    if (ensureAddress()) {
      setIsEditingSavedAddress(false);
      setCurrentStep("payment");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleContinueFromPayment = () => {
    setCurrentStep("review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinalOrderSubmit = async () => {
    if (items.length === 0) {
      showToast("Your cart is empty");
      router.push("/cart");
      return;
    }

    setIsProcessing(true);

    try {
      // Create Order — persists to DB via API
      const order = await createOrder(address, paymentMethod);

      if (paymentMethod === "cod") {
        showToast("Order Placed Successfully! (Cash on Delivery)");
      } else {
        showToast("Payment Successful! Order confirmed.");
      }

      // Navigate to dedicated confirmation route
      router.push(`/order-success/${order.orderId}`);
    } catch (err) {
      console.error("Order placement error:", err);
      showToast("Failed to place order. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-20 sm:pb-28 w-full">
        {/* Header — same voice as the landing sections */}
        <header className="text-center max-w-3xl mx-auto mb-6 sm:mb-8">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            Almost there
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
            Check<span className="text-[#215E3F] font-serif italic font-medium tracking-normal">out</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-500">
            Three quick steps and your groceries are on their way.
          </p>
        </header>

        {/* Steps */}
        <ol className="mx-auto mb-8 sm:mb-10 flex w-fit items-center gap-1 rounded-full border border-stone-200/80 bg-[#F3EEE5] p-1.5">
          {(
            [
              ["delivery", "Delivery"],
              ["payment", "Payment"],
              ["review", "Review"],
            ] as const
          ).map(([step, label], i) => {
            const order = ["delivery", "payment", "review"];
            const active = currentStep === step;
            const done = order.indexOf(currentStep) > i;
            return (
              <li key={step}>
                <button
                  onClick={() => {
                    if (step === "delivery" || ensureAddress()) setCurrentStep(step);
                  }}
                  aria-current={active ? "step" : undefined}
                  className={`flex items-center gap-2 rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    active ? "bg-[#1E4D38] text-white" : done ? "text-[#1E4D38] hover:bg-[#FAF7F2]" : "text-stone-500 hover:bg-[#FAF7F2]"
                  }`}
                >
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
                      active ? "bg-white/20" : done ? "bg-[#1E4D38] text-white" : "bg-[#FAF7F2] text-stone-500"
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
                  </span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>

        {/* Empty Cart Guard */}
        {items.length === 0 ? (
          <section className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] px-6 py-20 sm:py-24 text-center">
            <div className="mx-auto max-w-lg">
              <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#FAF7F2] shadow-sm">
                <ShoppingBag className="h-7 w-7 text-[#1E4D38]" />
              </span>
              <h2 className="font-serif text-4xl sm:text-5xl tracking-tight leading-[1.05] text-stone-900">
                Nothing to check <span className="italic text-[#1E4D38]">out.</span>
              </h2>
              <p className="mt-4 text-base text-stone-500 leading-relaxed">Add a few things to your cart first.</p>
              <Link
                href="/products"
                className="group mt-8 inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#163C2B]"
              >
                Start shopping
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </section>
        ) : (
          /* Main Two-Column Checkout Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: Checkout Form Sections (Cols 8 / 12) */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* SECTION 1: Delivery Information */}
              <div className="rounded-[2rem] border border-stone-200/70 bg-white/70 p-6 sm:p-8 space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-full bg-[#1E4D38] text-white flex items-center justify-center font-bold text-sm shrink-0">
                    1
                  </div>
                  <div>
                    <h2 className="font-serif text-2xl text-stone-900 leading-tight">
                      Delivery Information
                    </h2>
                    <p className="text-sm text-stone-500 mt-1">
                      Enter your address details for delivery.
                    </p>
                  </div>
                </div>

                {/* Radio Option 1: Use Saved Address (Screenshot 2 match) */}
                <div className="space-y-3 pt-2">
                  <label
                    onClick={() => {
                      setAddressMode("saved");
                    }}
                    className="flex items-center gap-3 cursor-pointer select-none"
                  >
                    <input
                      type="radio"
                      name="addressMode"
                      checked={addressMode === "saved"}
                      onChange={() => setAddressMode("saved")}
                      className="w-4 h-4 text-[#1E4D38] focus:ring-[#1E4D38] accent-[#1E4D38] cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm font-bold text-stone-800">
                      Use Saved Address
                    </span>
                  </label>

                  {/* Saved Address Card (Sage Green Card) */}
                  {addressMode === "saved" && !isEditingSavedAddress && (
                    <div className="ml-7 bg-[#F3EEE5] border border-stone-200/70 rounded-2xl p-4 sm:p-5 flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1E4D38] shrink-0">
                          <Home className="w-5 h-5" />
                        </div>
                        <div className="text-xs sm:text-sm space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-stone-900">
                              {address.addressType === "hostel"
                                ? "Hostel Address (Default)"
                                : address.addressType === "home"
                                ? "Home Address (Default)"
                                : "Delivery Address (Default)"}
                            </span>
                          </div>
                          <p className="text-stone-700 font-medium">
                            {address.fullName} ({address.phoneNumber})
                          </p>
                          <p className="text-stone-600">
                            {address.addressLine}
                          </p>
                          <p className="text-stone-600">
                            {address.city}, {address.state} - {address.pincode}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setIsEditingSavedAddress(true)}
                        className="text-xs font-bold text-[#1E4D38] hover:underline flex items-center gap-1 cursor-pointer shrink-0 pt-0.5"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  )}

                  {/* Inline Address Form (when editing or entering new) */}
                  {(addressMode === "new" || isEditingSavedAddress) && (
                    <div className="ml-7 p-5 rounded-2xl bg-[#F3EEE5] border border-stone-200/70 space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-stone-300/50">
                        <span className="text-xs font-bold text-stone-800">
                          {isEditingSavedAddress
                            ? "Edit Delivery Address"
                            : "New Delivery Address Details"}
                        </span>
                        {isEditingSavedAddress && (
                          <button
                            onClick={() => setIsEditingSavedAddress(false)}
                            className="text-xs font-semibold text-stone-500 hover:text-stone-800"
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Recipient Full Name */}
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                            Recipient Full Name *
                          </label>
                          <input
                            type="text"
                            value={address.fullName}
                            data-field="fullName"
                            aria-invalid={Boolean(addressErrors.fullName)}
                            onChange={(e) =>
                              setAddress({ ...address, fullName: e.target.value })
                            }
                            placeholder="e.g. Juhi Gupta"
                            className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38] aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-200"
                          />
                          {addressErrors.fullName && (
                            <p className="text-[11px] text-rose-600 mt-1">
                              {addressErrors.fullName}
                            </p>
                          )}
                        </div>

                        {/* Phone Number */}
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            value={address.phoneNumber}
                            data-field="phoneNumber"
                            aria-invalid={Boolean(addressErrors.phoneNumber)}
                            onChange={(e) =>
                              setAddress({
                                ...address,
                                phoneNumber: e.target.value,
                              })
                            }
                            placeholder="10-digit mobile number"
                            className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38] aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-200"
                          />
                          {addressErrors.phoneNumber && (
                            <p className="text-[11px] text-rose-600 mt-1">
                              {addressErrors.phoneNumber}
                            </p>
                          )}
                        </div>

                        {/* Street Address */}
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                            Flat / Hostel / Street Address *
                          </label>
                          <input
                            type="text"
                            value={address.addressLine}
                            data-field="addressLine"
                            aria-invalid={Boolean(addressErrors.addressLine)}
                            onChange={(e) =>
                              setAddress({
                                ...address,
                                addressLine: e.target.value,
                              })
                            }
                            placeholder="e.g. TT Block, Room 307, Campus Hostel"
                            className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38] aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-200"
                          />
                          {addressErrors.addressLine && (
                            <p className="text-[11px] text-rose-600 mt-1">
                              {addressErrors.addressLine}
                            </p>
                          )}
                        </div>

                        {/* City */}
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                            City *
                          </label>
                          <input
                            type="text"
                            value={address.city}
                            data-field="city"
                            aria-invalid={Boolean(addressErrors.city)}
                            onChange={(e) =>
                              setAddress({ ...address, city: e.target.value })
                            }
                            placeholder="e.g. Vellore"
                            className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38] aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-200"
                          />
                          {addressErrors.city && (
                            <p className="text-[11px] text-rose-600 mt-1">
                              {addressErrors.city}
                            </p>
                          )}
                        </div>

                        {/* State & Pincode */}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                              State *
                            </label>
                            <input
                              type="text"
                              value={address.state}
                            data-field="state"
                            aria-invalid={Boolean(addressErrors.state)}
                              onChange={(e) =>
                                setAddress({
                                  ...address,
                                  state: e.target.value,
                                })
                              }
                              placeholder="e.g. Tamil Nadu"
                              className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38] aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-200"
                            />
                            {addressErrors.state && (
                              <p className="text-[11px] text-rose-600 mt-1">
                                {addressErrors.state}
                              </p>
                            )}
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-1.5">
                              Pincode *
                            </label>
                            <input
                              type="text"
                              value={address.pincode}
                            data-field="pincode"
                            aria-invalid={Boolean(addressErrors.pincode)}
                              onChange={(e) =>
                                setAddress({
                                  ...address,
                                  pincode: e.target.value,
                                })
                              }
                              placeholder="632014"
                              className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38] aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-200"
                            />
                            {addressErrors.pincode && (
                              <p className="text-[11px] text-rose-600 mt-1">
                                {addressErrors.pincode}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Address Type Buttons */}
                      <div className="pt-2 flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-stone-500 mr-2">
                          Address Tag:
                        </span>
                        {(["hostel", "home", "work", "other"] as const).map(
                          (type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() =>
                                setAddress({ ...address, addressType: type })
                              }
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer ${
                                address.addressType === type
                                  ? "bg-[#1E4D38] text-white"
                                  : "bg-[#FAF7F2] border border-stone-200 text-stone-700 hover:border-[#1E4D38]/40"
                              }`}
                            >
                              {type}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* Radio Option 2: Add New Address */}
                  <label
                    onClick={() => {
                      setAddressMode("new");
                    }}
                    className="flex items-center justify-between p-4 rounded-2xl border border-dashed border-stone-300 hover:border-[#1E4D38]/50 hover:bg-[#FAF7F2] cursor-pointer transition select-none"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="addressMode"
                        checked={addressMode === "new"}
                        onChange={() => setAddressMode("new")}
                        className="w-4 h-4 text-[#1E4D38] focus:ring-[#1E4D38] accent-[#1E4D38] cursor-pointer"
                      />
                      <span className="text-xs sm:text-sm font-bold text-stone-800 flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add New Address</span>
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  </label>
                </div>

                {currentStep === "delivery" && (
                  <div className="pt-3 flex justify-end">
                    <button
                      onClick={handleContinueFromDelivery}
                      className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1E4D38] hover:bg-[#163C2B] text-white font-semibold text-sm shadow-[0_14px_30px_-12px_rgba(30,77,56,0.7)] transition-colors cursor-pointer"
                    >
                      <span>Continue to Payment</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* SECTION 2: Payment Method */}
              <div className="rounded-[2rem] border border-stone-200/70 bg-white/70 p-6 sm:p-8 space-y-5">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${
                      currentStep === "payment" || currentStep === "review"
                        ? "bg-[#1E4D38] text-white"
                        : "bg-stone-100 text-stone-500"
                    }`}
                  >
                    2
                  </div>
                  <div>
                    <h2 className="font-serif text-2xl text-stone-900 leading-tight">
                      Payment Method
                    </h2>
                    <p className="text-sm text-stone-500 mt-1">
                      Choose a payment method (demo payment).
                    </p>
                  </div>
                </div>

                {/* 2x2 Payment Options Grid matching Screenshot 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  
                  {/* Option 1: UPI */}
                  <label
                    onClick={() => setPaymentMethod("upi")}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                      paymentMethod === "upi"
                        ? "border-[#1E4D38] bg-white ring-2 ring-[#1E4D38]/10"
                        : "border-stone-200/70 hover:border-stone-300 bg-[#FAF7F2]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "upi"}
                      onChange={() => setPaymentMethod("upi")}
                      className="w-4 h-4 text-[#1E4D38] focus:ring-[#1E4D38] accent-[#1E4D38] cursor-pointer mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#F3EEE5] text-[#1E4D38] flex items-center justify-center shrink-0">
                          <Smartphone className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-sm text-stone-900">
                          UPI
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
                        Pay using any UPI app (e.g., GPay, PhonePe, Paytm)
                      </p>

                      {paymentMethod === "upi" && (
                        <div className="mt-3 pt-2 border-t border-stone-200/70">
                          <span className="text-[11px] font-bold text-[#1E4D38] block mb-1">
                            Demo UPI ID:
                          </span>
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-[#1E4D38]"
                          />
                        </div>
                      )}
                    </div>
                  </label>

                  {/* Option 2: Card */}
                  <label
                    onClick={() => setPaymentMethod("card")}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                      paymentMethod === "card"
                        ? "border-[#1E4D38] bg-white ring-2 ring-[#1E4D38]/10"
                        : "border-stone-200/70 hover:border-stone-300 bg-[#FAF7F2]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "card"}
                      onChange={() => setPaymentMethod("card")}
                      className="w-4 h-4 text-[#1E4D38] focus:ring-[#1E4D38] accent-[#1E4D38] cursor-pointer mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#F3EEE5] text-[#1E4D38] flex items-center justify-center shrink-0">
                          <CreditCard className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-sm text-stone-900">
                          Card
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
                        Use debit/credit card (Demo)
                      </p>

                      {paymentMethod === "card" && (
                        <div className="mt-3 pt-2 border-t border-stone-200/70 text-[11px] text-stone-600 space-y-1">
                          <div className="font-mono bg-[#FAF7F2] p-2 rounded-lg border border-stone-200">
                            •••• •••• •••• 4242 (Demo VISA)
                          </div>
                        </div>
                      )}
                    </div>
                  </label>

                  {/* Option 3: Net Banking */}
                  <label
                    onClick={() => setPaymentMethod("netbanking")}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                      paymentMethod === "netbanking"
                        ? "border-[#1E4D38] bg-white ring-2 ring-[#1E4D38]/10"
                        : "border-stone-200/70 hover:border-stone-300 bg-[#FAF7F2]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "netbanking"}
                      onChange={() => setPaymentMethod("netbanking")}
                      className="w-4 h-4 text-[#1E4D38] focus:ring-[#1E4D38] accent-[#1E4D38] cursor-pointer mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#F3EEE5] text-[#1E4D38] flex items-center justify-center shrink-0">
                          <Building className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-sm text-stone-900">
                          Net Banking
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
                        Use your bank account (Demo)
                      </p>

                      {paymentMethod === "netbanking" && (
                        <div className="mt-3 pt-2 border-t border-stone-200/70 text-[11px] text-stone-600">
                          Select bank: HDFC, ICICI, SBI, Axis (Simulated)
                        </div>
                      )}
                    </div>
                  </label>

                  {/* Option 4: Cash on Delivery */}
                  <label
                    onClick={() => setPaymentMethod("cod")}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                      paymentMethod === "cod"
                        ? "border-[#1E4D38] bg-white ring-2 ring-[#1E4D38]/10"
                        : "border-stone-200/70 hover:border-stone-300 bg-[#FAF7F2]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="w-4 h-4 text-[#1E4D38] focus:ring-[#1E4D38] accent-[#1E4D38] cursor-pointer mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#F3EEE5] text-[#1E4D38] flex items-center justify-center shrink-0">
                          <Banknote className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-sm text-stone-900">
                          Cash on Delivery
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
                        Pay when you receive the order (Demo)
                      </p>

                      {paymentMethod === "cod" && (
                        <div className="mt-3 pt-2 border-t border-stone-200/70 text-[11px] text-[#7A3A1E] bg-[#F6E3D8] p-2 rounded-lg">
                          Payment will be collected by the delivery executive at your doorstep.
                        </div>
                      )}
                    </div>
                  </label>

                </div>

                {/* Security Footnote & Continue Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-stone-200/70">
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <ShieldCheck className="w-4 h-4 text-[#1E4D38] shrink-0" />
                    <span>
                      Your payment information is secure and encrypted (Demo Environment).
                    </span>
                  </div>

                  {currentStep === "payment" && (
                    <button
                      onClick={handleContinueFromPayment}
                      className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#1E4D38] hover:bg-[#163C2B] text-white font-semibold text-sm shadow-[0_14px_30px_-12px_rgba(30,77,56,0.7)] transition-colors cursor-pointer shrink-0"
                    >
                      <span>Continue to Review</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

              </div>

              {/* SECTION 3: Order Review (When on Review step) */}
              {currentStep === "review" && (
                <div className="rounded-[2rem] border border-[#1E4D38]/25 bg-white p-6 sm:p-8 space-y-5 animate-in fade-in duration-300">
                  <div className="flex items-start gap-3.5">
                    <div className="w-8 h-8 rounded-full bg-[#1E4D38] text-white flex items-center justify-center font-bold text-sm shrink-0">
                      3
                    </div>
                    <div>
                      <h2 className="font-serif text-2xl text-stone-900 leading-tight">
                        Review Your Order
                      </h2>
                      <p className="text-sm text-stone-500 mt-1">
                        Please verify your delivery address and payment choice.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-2xl bg-[#F3EEE5] text-sm">
                    {/* Delivery summary */}
                    <div>
                      <span className="font-bold text-stone-500 uppercase tracking-wider text-[11px] block mb-1">
                        Shipping Address
                      </span>
                      <p className="font-bold text-stone-900">{address.fullName}</p>
                      <p className="text-stone-600">{address.addressLine}</p>
                      <p className="text-stone-600">
                        {address.city}, {address.state} - {address.pincode}
                      </p>
                      <p className="text-stone-500 mt-1">Phone: {address.phoneNumber}</p>
                    </div>

                    {/* Payment choice summary */}
                    <div>
                      <span className="font-bold text-stone-500 uppercase tracking-wider text-[11px] block mb-1">
                        Payment Selection
                      </span>
                      <div className="flex items-center gap-2 font-bold text-stone-900">
                        {paymentMethod === "upi" && <Smartphone className="w-4 h-4 text-[#1E4D38]" />}
                        {paymentMethod === "card" && <CreditCard className="w-4 h-4 text-[#1E4D38]" />}
                        {paymentMethod === "netbanking" && <Building className="w-4 h-4 text-[#1E4D38]" />}
                        {paymentMethod === "cod" && <Banknote className="w-4 h-4 text-[#1E4D38]" />}
                        <span className="uppercase">{paymentMethod}</span>
                      </div>
                      <p className="text-stone-600 mt-1">
                        {paymentMethod === "cod"
                          ? "Payment due at delivery"
                          : "Simulated online transaction"}
                      </p>
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF7F2] text-[#1E4D38] text-xs font-semibold">
                        <Truck className="w-3.5 h-3.5" />
                        <span>Delivery within 2-3 business days</span>
                      </div>
                    </div>
                  </div>

                  {/* Final Submit Button */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <button
                      onClick={() => setCurrentStep("payment")}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Payment</span>
                    </button>

                    <button
                      onClick={handleFinalOrderSubmit}
                      disabled={isProcessing}
                      className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#1E4D38] hover:bg-[#163C2B] active:scale-[0.98] text-white font-bold text-sm sm:text-base shadow-[0_14px_30px_-12px_rgba(30,77,56,0.7)] transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isProcessing ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Processing Demo Payment...</span>
                        </>
                      ) : paymentMethod === "cod" ? (
                        <>
                          <Check className="w-5 h-5" />
                          <span>Place Order (Cash on Delivery)</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>Complete Demo Payment ({formatINR(finalTotal).replace(/\.00$/, "")})</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* RIGHT COLUMN: Order Summary matching Screenshot 2 (Cols 4 / 12) */}
            <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
              
              <div className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] p-6 sm:p-7">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-serif text-2xl text-stone-900">Your order</h2>
                  <Link href="/cart" className="text-xs font-semibold text-[#1E4D38] hover:underline underline-offset-2">
                    Edit cart
                  </Link>
                </div>

                <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1 no-scrollbar">
                  {items.map(({ product, quantity }) => (
                    <li key={product.productId} className="flex items-center gap-3">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#FAF7F2]">
                        <Image src={product.imageUrl} alt={product.productName} fill sizes="48px" className="object-cover" />
                        <span className="absolute -right-0 -top-0 grid h-5 min-w-5 place-items-center rounded-bl-lg bg-[#1E4D38] px-1 text-[10px] font-bold text-white">
                          {quantity}
                        </span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-stone-900">{product.productName}</p>
                        <p className="text-xs text-stone-500">{formatINR(product.price).replace(/\.00$/, "")} each</p>
                      </div>
                      <span className="text-sm font-bold text-stone-900">
                        {formatINR(product.price * quantity).replace(/\.00$/, "")}
                      </span>
                    </li>
                  ))}
                </ul>

                <dl className="mt-5 space-y-3 border-t border-stone-300/50 pt-5 text-sm text-stone-600">
                  <div className="flex justify-between">
                    <dt>
                      Subtotal ({totalCount} item{totalCount === 1 ? "" : "s"})
                    </dt>
                    <dd className="font-semibold text-stone-900">{formatINR(subtotal).replace(/\.00$/, "")}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Delivery</dt>
                    <dd className={`font-semibold ${deliveryFee === 0 ? "text-[#1E4D38]" : "text-stone-900"}`}>
                      {deliveryFee === 0 ? "Free" : formatINR(deliveryFee).replace(/\.00$/, "")}
                    </dd>
                  </div>
                </dl>

                {/* how close the order is to free delivery */}
                <div className="mt-5">
                  <div className="flex items-center gap-2 text-xs text-stone-600">
                    <Truck className="h-4 w-4 text-[#1E4D38]" />
                    {subtotal >= 1000 || deliveryFee === 0 ? (
                      <span>
                        <span className="font-semibold text-[#1E4D38]">Free delivery</span> applied to this order
                      </span>
                    ) : (
                      <span>
                        Add <span className="font-semibold text-stone-900">{formatINR(Math.max(0, 1000 - subtotal)).replace(/\.00$/, "")}</span> more for free delivery
                      </span>
                    )}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200/80">
                    <div
                      className="h-full rounded-full bg-[#1E4D38] transition-[width] duration-500"
                      style={{ width: `${subtotal >= 1000 || deliveryFee === 0 ? 100 : Math.min(100, (subtotal / 1000) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-baseline justify-between border-t border-stone-300/50 pt-5">
                  <span className="text-sm font-semibold text-stone-700">Total</span>
                  <span className="text-3xl font-extrabold tracking-tight text-stone-900">
                    {formatINR(finalTotal).replace(/\.00$/, "")}
                  </span>
                </div>

                <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1E4D38]" />
                  Secure checkout · demo payments only
                </p>
              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}
