"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  CreditCard,
  MapPin,
  ShoppingBag,
  RefreshCw,
  User,
  ArrowRight,
} from "lucide-react";
import { fetchApi, ApiError } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import { OrderSummary, OrderDetail, OrderStatus } from "@/types/orders";
import { authClient } from "@/lib/auth-client";
import { Navbar } from "@/components/store/Navbar";
import { CinematicFooter } from "@/components/ui/motion-footer";
import ConfirmModal from "@/components/ui/confirm-modal";

const price = (n: number | string) => formatINR(Number(n)).replace(/\.00$/, "");

/** soft, earthy status colours that sit on the beige page */
const STATUS_STYLE: Record<OrderStatus, { Icon: typeof Clock; pill: string }> = {
  Pending: { Icon: Clock, pill: "bg-[#F6E3D8] text-[#9A4523]" },
  Confirmed: { Icon: CheckCircle2, pill: "bg-[#E3EDE3] text-[#1E4D38]" },
  Shipped: { Icon: Truck, pill: "bg-[#DCEAE7] text-[#2B5F59]" },
  Delivered: { Icon: Package, pill: "bg-[#1E4D38] text-[#FAF7F2]" },
  Cancelled: { Icon: XCircle, pill: "bg-[#ECE7E0] text-stone-500" },
};

/** the delivery journey shown when an order is opened */
const STEPS: OrderStatus[] = ["Pending", "Confirmed", "Shipped", "Delivered"];

const STATUS_OPTIONS: { label: string; value: OrderStatus | "ALL" }[] = [
  { label: "All Orders", value: "ALL" },
  { label: "Pending", value: "Pending" },
  { label: "Confirmed", value: "Confirmed" },
  { label: "Shipped", value: "Shipped" },
  { label: "Delivered", value: "Delivered" },
  { label: "Cancelled", value: "Cancelled" },
];

export default function OrderHistoryClient() {
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const searchParams = useSearchParams();

  const urlStatus = searchParams.get("status");

  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | "ALL">(
    (urlStatus as OrderStatus) || "ALL"
  );

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthRestricted, setIsAuthRestricted] = useState(false);

  // Expanded order details state
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<number, OrderDetail>>({});
  const [loadingDetailsId, setLoadingDetailsId] = useState<number | null>(null);

  // Cancel order modal state
  const [orderToCancel, setOrderToCancel] = useState<OrderSummary | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = useCallback(async () => {
    // If session is still loading, wait
    if (sessionLoading) return;

    if (!session) {
      setIsAuthRestricted(true);
      setLoading(false);
      setOrders([]);
      return;
    }

    setLoading(true);
    setError(null);
    setIsAuthRestricted(false);

    // always just this account's orders, even for an admin (all orders live in the admin panel)
    const params = new URLSearchParams({ mine: "true" });
    if (selectedStatus !== "ALL") {
      params.append("status", selectedStatus);
    }

    try {
      const data = await fetchApi<OrderSummary[]>(`/api/orders?${params.toString()}`);
      setOrders(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setIsAuthRestricted(true);
      } else if (err instanceof ApiError) {
        setError(err.message || "Failed to load orders from the server.");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected network error occurred.");
      }
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, session, sessionLoading]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const toggleExpand = async (orderId: number) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }

    setExpandedOrderId(orderId);

    // If not cached, fetch detail
    if (!detailsCache[orderId]) {
      setLoadingDetailsId(orderId);
      try {
        const detail = await fetchApi<OrderDetail>(`/api/orders/${orderId}`);
        setDetailsCache((prev) => ({ ...prev, [orderId]: detail }));
      } catch (err) {
        console.error("Failed to load order details for order #" + orderId, err);
      } finally {
        setLoadingDetailsId(null);
      }
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!orderToCancel) return;
    setCancelling(true);
    setError(null);
    try {
      await fetchApi(`/api/orders/${orderToCancel.orderId}/cancel`, {
        method: "POST",
      });
      const updatedDetails = await fetchApi<OrderDetail>(`/api/orders/${orderToCancel.orderId}`);
      setDetailsCache((prev) => ({ ...prev, [orderToCancel.orderId]: updatedDetails }));
      setOrders((prev) =>
        selectedStatus !== "ALL" && selectedStatus !== "Cancelled"
          ? prev.filter((o) => o.orderId !== orderToCancel.orderId)
          : prev.map((o) =>
              o.orderId === orderToCancel.orderId ? { ...o, orderStatus: "Cancelled" } : o
            )
      );
      setOrderToCancel(null);
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Failed to cancel order.";
      setError(msg);
      setOrderToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <Navbar />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-20 sm:pb-28">
        {/* Header — same voice as the landing sections */}
        <header className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            Order history
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
            Your <span className="text-[#215E3F] font-serif italic font-medium tracking-normal">Orders</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-500">
            {!loading && !isAuthRestricted && orders.length > 0
              ? `${orders.length} order${orders.length === 1 ? "" : "s"}${selectedStatus !== "ALL" ? ` · ${selectedStatus.toLowerCase()}` : ""}`
              : "Track deliveries and look back at what you bought."}
          </p>
        </header>

        {/* Status filter — follows you down the page */}
        {!isAuthRestricted && (
          <div className="sticky top-20 z-30 mb-6 sm:mb-8">
            <div className="flex items-center gap-2 rounded-full border border-stone-200/80 bg-[#FAF7F2]/85 p-1.5 shadow-[0_12px_30px_-18px_rgba(24,32,27,0.35)] backdrop-blur-md">
              <div role="tablist" aria-label="Filter orders by status" className="flex flex-1 gap-1 overflow-x-auto no-scrollbar">
                {STATUS_OPTIONS.map((opt) => {
                  const isActive = selectedStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedStatus(opt.value)}
                      className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        isActive ? "bg-[#1E4D38] text-white" : "text-stone-600 hover:bg-white hover:text-[#1E4D38]"
                      }`}
                    >
                      {opt.value === "ALL" ? "All" : opt.label}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => loadOrders()}
                disabled={loading}
                aria-label="Refresh orders"
                title="Refresh"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-stone-500 transition-colors hover:bg-white hover:text-[#1E4D38] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>
        )}

        {/* Signed out */}
        {isAuthRestricted && !sessionLoading && (
          <Panel
            Icon={User}
            title={<>Sign in to see your <span className="italic text-[#1E4D38]">orders.</span></>}
            text="Your order history is tied to your account. Log in to see receipts and delivery status."
          >
            <Link
              href="/login?redirect=/orders"
              className="group inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#163C2B]"
            >
              Log in
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/products"
              className="inline-flex items-center rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-stone-400"
            >
              Continue shopping
            </Link>
          </Panel>
        )}

        {/* Server error */}
        {error && !isAuthRestricted && (
          <div className="flex items-start gap-3 rounded-[1.75rem] border border-[#EBCFC0] bg-[#F8EDE6] p-5 text-[#7A3A1E]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="flex-1">
              <h3 className="text-sm font-semibold">We couldn&apos;t load your orders</h3>
              <p className="mt-0.5 text-xs opacity-80">{error}</p>
              <button
                onClick={() => loadOrders()}
                className="mt-2 text-xs font-semibold underline underline-offset-2 cursor-pointer"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="animate-pulse rounded-[1.75rem] border border-stone-200/60 bg-white/60 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="h-5 w-32 rounded-full bg-[#ECE7E0]" />
                    <div className="h-3 w-24 rounded-full bg-[#F3EEE5]" />
                  </div>
                  <div className="h-6 w-20 rounded-full bg-[#ECE7E0]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && !error && !isAuthRestricted && orders.length === 0 && (
          <Panel
            Icon={ShoppingBag}
            title={
              selectedStatus !== "ALL" ? (
                <>
                  Nothing <span className="italic text-[#1E4D38]">{selectedStatus.toLowerCase()}</span> right now.
                </>
              ) : (
                <>
                  No orders <span className="italic text-[#1E4D38]">yet.</span>
                </>
              )
            }
            text={
              selectedStatus !== "ALL"
                ? "Try another filter to see the rest of your orders."
                : "Fresh groceries and daily essentials are a few taps away."
            }
          >
            {selectedStatus !== "ALL" && (
              <button
                onClick={() => setSelectedStatus("ALL")}
                className="inline-flex items-center rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-stone-400 cursor-pointer"
              >
                Show all orders
              </button>
            )}
            <Link
              href="/products"
              className="group inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#163C2B]"
            >
              Start shopping
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Panel>
        )}

        {/* Orders */}
        {!loading && orders.length > 0 && (
          <ul className="space-y-3">
            {orders.map((order) => {
              const { Icon, pill } = STATUS_STYLE[order.orderStatus] ?? STATUS_STYLE.Pending;
              const isExpanded = expandedOrderId === order.orderId;
              const details = detailsCache[order.orderId];
              const isLoadingDetails = loadingDetailsId === order.orderId;

              return (
                <li
                  key={order.orderId}
                  className={`overflow-hidden rounded-[1.75rem] border transition-colors ${
                    isExpanded ? "border-stone-200 bg-white" : "border-stone-200/70 bg-white/70 hover:bg-white"
                  }`}
                >
                  {/* Summary row — the whole row opens the order */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(order.orderId)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center gap-4 p-4 sm:p-5 text-left cursor-pointer"
                  >
                    <span className="hidden sm:grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F3EEE5] text-[#1E4D38]">
                      <ShoppingBag className="h-5 w-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-xl text-stone-900">Order #{order.orderId}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${pill}`}>
                          <Icon size={12} strokeWidth={2.4} />
                          {order.orderStatus}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-stone-500">
                        {formatDate(order.orderDate)}
                        {order.shippingAddress && <span className="hidden sm:inline"> · {order.shippingAddress}</span>}
                      </p>
                    </div>

                    <span className="shrink-0 text-right">
                      <span className="block text-base sm:text-lg font-bold text-stone-900">{price(order.totalAmount)}</span>
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-stone-400 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`}
                    />
                  </button>

                  {/* Details */}
                  {isExpanded && (
                    <div className="border-t border-stone-200/70 bg-[#FAF7F2]/60 p-4 sm:p-6">
                      {isLoadingDetails && (
                        <div className="flex items-center justify-center gap-2 py-8 text-xs text-stone-500">
                          <RefreshCw size={15} className="animate-spin text-[#1E4D38]" />
                          Loading your receipt…
                        </div>
                      )}

                      {!isLoadingDetails && details && (
                        <div className="space-y-6">
                          <Tracker status={order.orderStatus} />

                          <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
                            {/* Items */}
                            <section className="lg:col-span-3">
                              <h4 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-stone-400">
                                Items ({details.items?.length || 0})
                              </h4>
                              <div className="divide-y divide-stone-200/70 rounded-2xl bg-white">
                                {details.items && details.items.length > 0 ? (
                                  details.items.map((item) => (
                                    <div key={item.orderDetailId} className="flex items-center gap-3 p-3">
                                      <Link
                                        href={`/products/${item.productId}`}
                                        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F3EEE5]"
                                      >
                                        {item.imageUrl ? (
                                          <Image src={item.imageUrl} alt={item.productName ?? ""} fill sizes="48px" className="object-cover" />
                                        ) : (
                                          <Package className="absolute inset-0 m-auto h-5 w-5 text-[#1E4D38]" />
                                        )}
                                      </Link>
                                      <div className="min-w-0 flex-1">
                                        <Link
                                          href={`/products/${item.productId}`}
                                          className="block truncate text-sm font-semibold text-stone-900 hover:text-[#1E4D38]"
                                        >
                                          {item.productName || `Product #${item.productId}`}
                                        </Link>
                                        <span className="text-xs text-stone-500">
                                          {item.quantity} × {price(item.unitPrice)}
                                        </span>
                                      </div>
                                      <span className="text-sm font-bold text-stone-900">
                                        {price(Number(item.unitPrice) * item.quantity)}
                                      </span>
                                    </div>
                                  ))
                                ) : (
                                  <p className="p-4 text-center text-xs text-stone-500">No items recorded for this order.</p>
                                )}
                              </div>
                            </section>

                            {/* Payment + delivery */}
                            <div className="space-y-5 lg:col-span-2">
                              <section>
                                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-stone-400">Payment</h4>
                                <div className="space-y-2.5 rounded-2xl bg-white p-4 text-sm">
                                  {details.payment ? (
                                    <>
                                      <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-1.5 text-stone-500">
                                          <CreditCard size={14} />
                                          {details.payment.paymentMethod}
                                        </span>
                                        <span
                                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                            details.payment.paymentStatus === "Completed"
                                              ? "bg-[#E3EDE3] text-[#1E4D38]"
                                              : details.payment.paymentStatus === "Refunded"
                                              ? "bg-[#DCEAE7] text-[#2B5F59]"
                                              : "bg-[#F6E3D8] text-[#9A4523]"
                                          }`}
                                        >
                                          {details.payment.paymentStatus}
                                        </span>
                                      </div>
                                      <div className="flex items-baseline justify-between border-t border-stone-200/70 pt-2.5">
                                        <span className="text-stone-500">Paid</span>
                                        <span className="text-lg font-bold text-stone-900">{price(details.payment.amount)}</span>
                                      </div>
                                      {details.payment.paymentDate && (
                                        <p className="text-right text-[11px] text-stone-400">
                                          on {formatDate(details.payment.paymentDate)}
                                        </p>
                                      )}
                                    </>
                                  ) : (
                                    <p className="text-stone-400">No payment recorded yet.</p>
                                  )}
                                </div>
                              </section>

                              <section>
                                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-stone-400">Delivering to</h4>
                                <div className="flex items-start gap-2 rounded-2xl bg-white p-4 text-sm text-stone-700">
                                  <MapPin size={16} className="mt-0.5 shrink-0 text-[#1E4D38]" />
                                  <span>{details.shippingAddress || "Standard delivery address"}</span>
                                </div>
                              </section>

                              {(order.orderStatus === "Pending" || order.orderStatus === "Confirmed") && (
                                <div className="pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setOrderToCancel(order)}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 cursor-pointer"
                                  >
                                    <XCircle size={16} />
                                    Cancel Order
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <ConfirmModal
        isOpen={orderToCancel !== null}
        title={orderToCancel ? `Cancel Order #${orderToCancel.orderId}?` : "Cancel Order?"}
        description="Are you sure you want to cancel this order? Items will be returned to stock and any completed payment will be marked for refund."
        confirmText="Yes, Cancel Order"
        cancelText="Keep Order"
        confirmVariant="danger"
        isLoading={cancelling}
        onConfirm={handleConfirmCancelOrder}
        onClose={() => {
          if (!cancelling) setOrderToCancel(null);
        }}
      />

      <CinematicFooter />
    </div>
  );
}

/** Pending → Confirmed → Shipped → Delivered, with the current step filled in */
function Tracker({ status }: { status: OrderStatus }) {
  if (status === "Cancelled") {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-[#ECE7E0] px-4 py-3 text-sm text-stone-600">
        <XCircle className="h-4 w-4" />
        This order was cancelled.
      </div>
    );
  }
  const current = STEPS.indexOf(status);
  return (
    <ol className="flex items-center">
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold transition-colors ${
                  done ? "bg-[#1E4D38] text-white" : "border border-stone-300 bg-white text-stone-400"
                }`}
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`text-[11px] font-semibold ${done ? "text-[#1E4D38]" : "text-stone-400"}`}>{step}</span>
            </div>
            {i < STEPS.length - 1 && (
              <span className={`mx-2 mb-5 h-0.5 flex-1 rounded-full ${i < current ? "bg-[#1E4D38]" : "bg-stone-200"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** a calm beige panel for the signed-out and empty states */
function Panel({
  Icon,
  title,
  text,
  children,
}: {
  Icon: typeof Clock;
  title: React.ReactNode;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] px-6 py-16 sm:py-20 text-center">
      <div className="mx-auto max-w-lg">
        <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#FAF7F2] shadow-sm">
          <Icon className="h-7 w-7 text-[#1E4D38]" />
        </span>
        <h2 className="font-serif text-4xl sm:text-5xl tracking-tight leading-[1.05] text-stone-900">{title}</h2>
        <p className="mt-4 text-base text-stone-500 leading-relaxed">{text}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{children}</div>
      </div>
    </section>
  );
}
