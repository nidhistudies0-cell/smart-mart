"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Package,
  Truck,
  CreditCard,
  MapPin,
  Calendar,
  Hash,
  ArrowRight,
  Printer,
  ShoppingBag,
  Info,
  Smartphone,
  Building,
  Banknote,
} from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { CinematicFooter } from "@/components/ui/motion-footer";
import { fetchApi, ApiError } from "@/lib/api";
import { PLACEHOLDER_IMAGE } from "@/lib/product-mapper";
import { formatINR } from "@/lib/format";

interface ApiOrder {
  orderId: number;
  orderDate: string;
  orderStatus: string;
  totalAmount: string;
  shippingAddress: string | null;
  customerName: string | null;
  items: {
    orderDetailId: number;
    productId: number;
    quantity: number;
    unitPrice: string;
    productName: string | null;
    imageUrl: string | null;
  }[];
  payment: { paymentMethod: string; paymentStatus: string; amount: string } | null;
}

const PAYMENT_LABELS: Record<string, string> = {
  UPI: "UPI",
  Card: "Card",
  NetBanking: "Net Banking",
  Wallet: "Wallet",
  Cash: "Cash on Delivery",
};

export default function OrderSuccessPage() {
  const params = useParams();
  const orderId = params?.orderId as string;
  const [apiOrder, setApiOrder] = useState<ApiOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchApi<ApiOrder>(`/api/orders/${orderId}`)
      .then((data) => active && setApiOrder(data))
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError && err.status === 404
            ? "We couldn't find this order."
            : err instanceof Error
            ? err.message
            : "Failed to load order"
        );
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#1E4D38] border-t-transparent rounded-full animate-spin" />
        </main>
      </div>
    );
  }

  if (error || !apiOrder) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4 gap-4">
          <p className="text-stone-700 font-semibold">{error ?? "Order not found"}</p>
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-6 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#163C2B] transition-colors"
          >
            View your orders
          </Link>
        </main>
        <CinematicFooter />
      </div>
    );
  }

  const items = apiOrder.items.map((it) => ({
    productId: it.productId,
    productName: it.productName ?? `Product #${it.productId}`,
    imageUrl: it.imageUrl || PLACEHOLDER_IMAGE,
    price: Number(it.unitPrice),
    quantity: it.quantity,
  }));
  const subtotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
  const total = Number(apiOrder.totalAmount);
  const order = {
    orderId: apiOrder.orderId,
    orderDate: new Date(apiOrder.orderDate).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    paymentMethod: apiOrder.payment?.paymentMethod ?? "",
    paymentStatus: apiOrder.payment?.paymentStatus ?? "Pending",
    customerName: apiOrder.customerName ?? "",
    shippingAddress: apiOrder.shippingAddress ?? "",
    items,
    subtotal,
    deliveryFee: Math.max(0, total - subtotal),
    total,
  };

  const isCOD = order.paymentMethod === "Cash";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <Navbar />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-20 sm:pb-28">
        {/* Editorial Header — matching the landing & orders voice */}
        <header className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#E3EDE3] text-[#1E4D38] flex items-center justify-center mx-auto ring-8 ring-[#E3EDE3]/50">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2">
              Order Confirmed · #{order.orderId}
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-stone-900 tracking-tight leading-tight">
              Order{" "}
              <span className="text-[#215E3F] font-serif italic font-medium tracking-normal">
                Placed
              </span>{" "}
              Successfully
            </h1>
            <p className="mt-3 text-sm sm:text-base text-stone-500 leading-relaxed">
              Thank you for shopping with SmartMart! Your fresh groceries are being packed and prepared for dispatch.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F3EEE5] border border-stone-200/80 text-stone-600 text-xs">
            <Info className="w-3.5 h-3.5 text-[#1E4D38] shrink-0" />
            <span>
              Simulated demo order — no payment was charged and no physical delivery will be made.
            </span>
          </div>
        </header>

        <div className="space-y-6">
          {/* Quick Metadata 4-Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-[1.75rem] bg-[#F3EEE5] border border-stone-200/70">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#1E4D38] flex items-center justify-center shrink-0">
                <Hash className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Order Ref
                </span>
                <span className="text-sm font-bold text-stone-900 truncate block">
                  #{order.orderId}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#1E4D38] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Order Date
                </span>
                <span className="text-sm font-bold text-stone-900 truncate block">
                  {order.orderDate}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#1E4D38] flex items-center justify-center shrink-0">
                {order.paymentMethod === "UPI" ? (
                  <Smartphone className="w-4 h-4" />
                ) : order.paymentMethod === "Card" ? (
                  <CreditCard className="w-4 h-4" />
                ) : order.paymentMethod === "NetBanking" ? (
                  <Building className="w-4 h-4" />
                ) : (
                  <Banknote className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Payment
                </span>
                <span className="text-sm font-bold text-stone-900 truncate block">
                  {PAYMENT_LABELS[order.paymentMethod] ?? (order.paymentMethod || "—")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#1E4D38] flex items-center justify-center shrink-0">
                <Package className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Status
                </span>
                <span
                  className={`text-sm font-bold truncate block ${
                    isCOD ? "text-[#9A4523]" : "text-[#1E4D38]"
                  }`}
                >
                  {isCOD && order.paymentStatus === "Pending" ? "Due on Delivery" : order.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery Address & 1-Day Delivery Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Delivery Address Card */}
            <div className="rounded-[1.75rem] bg-[#F3EEE5] border border-stone-200/70 p-6 space-y-3">
              <div className="flex items-center gap-2.5 pb-2 border-b border-stone-200/70">
                <MapPin className="w-4 h-4 text-[#1E4D38]" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-stone-500">
                  Delivery Address
                </h3>
              </div>
              <div className="text-sm space-y-1 text-stone-700">
                {order.customerName && (
                  <p className="font-bold text-stone-900">{order.customerName}</p>
                )}
                <p className="leading-relaxed">{order.shippingAddress || "—"}</p>
              </div>
            </div>

            {/* Delivery Timeline Card */}
            <div className="rounded-[1.75rem] bg-[#E3EDE3] border border-[#C7DCC7] p-6 space-y-3">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#C7DCC7]">
                <Truck className="w-4 h-4 text-[#1E4D38]" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#1E4D38]">
                  Estimated Delivery
                </h3>
              </div>
              <div className="space-y-1.5">
                <p className="font-serif text-2xl text-[#1E4D38]">
                  Within 1 Day
                </p>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  Packed fresh in temperature-controlled boxes. Our delivery partner will contact you before arriving at your doorstep.
                </p>
              </div>
            </div>
          </div>

          {/* Purchased Items List */}
          {order.items && order.items.length > 0 && (
            <div className="rounded-[1.75rem] bg-[#F3EEE5] border border-stone-200/70 p-6 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-500 pb-2 border-b border-stone-200/70">
                Items in this Order ({order.items.length})
              </h3>

              <div className="divide-y divide-stone-200/70 rounded-2xl bg-white px-4">
                {order.items.map((product) => (
                  <div
                    key={product.productId}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Link
                        href={`/products/${product.productId}`}
                        className="relative w-14 h-14 rounded-xl bg-[#F3EEE5] shrink-0 overflow-hidden"
                      >
                        <Image
                          src={product.imageUrl}
                          alt={product.productName}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="min-w-0">
                        <Link
                          href={`/products/${product.productId}`}
                          className="text-sm font-semibold text-stone-900 hover:text-[#1E4D38] truncate block"
                        >
                          {product.productName}
                        </Link>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Qty: {product.quantity} × {formatINR(product.price).replace(/\.00$/, "")}
                        </p>
                      </div>
                    </div>

                    <div className="text-sm font-bold text-stone-900 shrink-0">
                      {formatINR(product.price * product.quantity).replace(/\.00$/, "")}
                    </div>
                  </div>
                ))}
              </div>

              {/* Final Totals Breakdown */}
              <div className="pt-3 space-y-2 text-sm text-stone-600 max-w-sm ml-auto">
                <div className="flex justify-between items-center">
                  <span>Items Subtotal</span>
                  <span className="font-semibold text-stone-900">
                    {formatINR(order.subtotal).replace(/\.00$/, "")}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span>Delivery Charges</span>
                  {order.deliveryFee === 0 ? (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E3EDE3] text-[#1E4D38]">
                      FREE
                    </span>
                  ) : (
                    <span className="font-semibold text-stone-900">
                      {formatINR(order.deliveryFee).replace(/\.00$/, "")}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-stone-200/80 flex justify-between items-baseline font-bold text-stone-900">
                  <span>Total Amount</span>
                  <span className="text-2xl font-extrabold text-[#1E4D38]">
                    {formatINR(order.total).replace(/\.00$/, "")}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Actions Row */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-stone-200 bg-white text-stone-700 font-semibold text-sm hover:bg-[#F3EEE5] transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <Link
                href="/orders"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-stone-200 bg-white text-stone-800 font-semibold text-sm hover:bg-[#F3EEE5] transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>View My Orders</span>
              </Link>

              <Link
                href="/products"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full bg-[#1E4D38] hover:bg-[#163C2B] text-[#FAF7F2] font-semibold text-sm transition-colors"
              >
                <span>Continue Shopping</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <CinematicFooter />
    </div>
  );
}
