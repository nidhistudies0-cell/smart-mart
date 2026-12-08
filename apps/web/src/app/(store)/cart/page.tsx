"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, ArrowRight, Truck, Leaf, ShieldCheck, RotateCcw } from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { CinematicFooter } from "@/components/ui/motion-footer";
import SplitText from "@/components/ui/SplitText";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/format";

const FREE_DELIVERY_FROM = 1000;
/** stock at or below this shows a "only N left" note on the row */
const LOW_STOCK = 5;

const price = (n: number) => formatINR(n).replace(/\.00$/, "");

export default function CartPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const {
    items,
    updateQuantity,
    removeFromCart,
    removeSelectedItems,
    clearCart,
    totalCount,
    lineItemCount,
    subtotal,
    deliveryFee,
    finalTotal,
    showToast,
  } = useCart();

  const [selectedIds, setSelectedIds] = useState<number[]>(() => items.map((i) => i.product.productId));
  const [showClearModal, setShowClearModal] = useState(false);

  // keep the selection limited to what is still in the cart
  const currentItemIds = items.map((i) => i.product.productId);
  const activeSelectedIds = selectedIds.filter((id) => currentItemIds.includes(id));
  const allSelected = items.length > 0 && activeSelectedIds.length === items.length;

  useEffect(() => {
    if (!sessionLoading && !session?.user) {
      router.push("/login");
    }
  }, [session, sessionLoading, router]);

  if (sessionLoading || !session?.user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2]">
        <div className="w-8 h-8 border-3 border-[#1E4D38] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleToggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : items.map((i) => i.product.productId));
  };

  const handleToggleItem = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleRemoveSelected = () => {
    if (activeSelectedIds.length === 0) {
      showToast("Please select items to remove");
      return;
    }
    removeSelectedItems(activeSelectedIds);
    setSelectedIds([]);
  };

  const freeDelivery = subtotal >= FREE_DELIVERY_FROM || deliveryFee === 0;
  const toFree = Math.max(0, FREE_DELIVERY_FROM - subtotal);
  const freeProgress = Math.min(100, (subtotal / FREE_DELIVERY_FROM) * 100);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <Navbar />

      <main className="flex-1 pt-8 sm:pt-12 pb-20 sm:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header — same voice as the landing sections */}
          <header className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
            <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
              Your basket
            </span>
            <SplitText
              tag="h1"
              className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight justify-center"
              effect="rise"
              hoverEffect="lift"
              splitType="chars"
              delay={30}
              duration={0.8}
            >
              <span>Your</span>{" "}
              <span className="text-[#215E3F] inline-block font-serif italic font-medium tracking-normal">Cart</span>
            </SplitText>
            <p className="mt-3 text-sm sm:text-base text-stone-500">
              {items.length === 0
                ? "Nothing in here yet."
                : `${totalCount} item${totalCount === 1 ? "" : "s"} ready when you are.`}
            </p>
          </header>

          {items.length === 0 ? (
            <EmptyCart />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
              {/* Items */}
              <section className="lg:col-span-8">
                <div className="flex items-center justify-between gap-3 px-1 pb-3">
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-stone-300 cursor-pointer accent-[#1E4D38]"
                    />
                    <span className="text-sm font-semibold text-stone-700">
                      Select all ({lineItemCount} {lineItemCount === 1 ? "item" : "items"})
                    </span>
                  </label>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleRemoveSelected}
                      disabled={activeSelectedIds.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs sm:text-sm font-medium text-stone-500 transition-colors hover:bg-white hover:text-rose-600 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-stone-500 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove selected</span>
                    </button>
                    <button
                      onClick={() => setShowClearModal(true)}
                      className="rounded-full px-3 py-2 text-xs sm:text-sm font-medium text-stone-500 transition-colors hover:bg-white hover:text-rose-600 cursor-pointer"
                    >
                      Clear cart
                    </button>
                  </div>
                </div>

                <ul className="space-y-3">
                  {items.map(({ product, quantity }) => {
                    const isChecked = activeSelectedIds.includes(product.productId);
                    const stock = product.currentStock ?? 0;
                    const isInStock = stock > 0;

                    return (
                      <li
                        key={product.productId}
                        className={`flex flex-col sm:flex-row sm:items-center gap-4 rounded-[1.75rem] border bg-white/70 p-3 sm:p-4 transition-colors ${
                          isChecked ? "border-stone-200/80" : "border-stone-200/50 opacity-70"
                        }`}
                      >
                        <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleItem(product.productId)}
                            aria-label={`Select ${product.productName}`}
                            className="w-4 h-4 rounded border-stone-300 cursor-pointer accent-[#1E4D38] shrink-0 ml-1"
                          />

                          <Link
                            href={`/products/${product.productId}`}
                            className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#F3EEE5] shrink-0 transition-opacity hover:opacity-90"
                          >
                            <Image
                              src={product.imageUrl}
                              alt={product.productName}
                              fill
                              sizes="80px"
                              className="object-cover"
                            />
                          </Link>

                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/products/${product.productId}`}
                              className="text-sm sm:text-base font-semibold text-stone-900 hover:text-[#1E4D38] transition-colors leading-snug line-clamp-1 block"
                            >
                              {product.productName}
                            </Link>
                            <p className="text-xs text-stone-500 mt-0.5">
                              {product.categoryName || "Grocery"} · {price(product.price)} each
                            </p>
                            {!isInStock ? (
                              <p className="mt-1 text-[11px] font-semibold text-rose-600">Out of stock</p>
                            ) : stock <= LOW_STOCK ? (
                              <p className="mt-1 text-[11px] font-semibold text-[#B4532A]">Only {stock} left</p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pl-8 sm:pl-0">
                          <div className="flex items-center rounded-full bg-[#F3EEE5] p-1">
                            <button
                              onClick={() => updateQuantity(product.productId, quantity - 1)}
                              aria-label="Decrease quantity"
                              className="grid w-8 h-8 place-items-center rounded-full text-stone-600 transition-colors hover:bg-white hover:text-stone-900 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-semibold text-stone-900">{quantity}</span>
                            <button
                              onClick={() => updateQuantity(product.productId, quantity + 1)}
                              disabled={quantity >= stock}
                              aria-label="Increase quantity"
                              className="grid w-8 h-8 place-items-center rounded-full text-stone-600 transition-colors hover:bg-white hover:text-stone-900 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="w-20 text-right text-base font-bold text-stone-900">
                            {price(product.price * quantity)}
                          </span>

                          <button
                            onClick={() => removeFromCart(product.productId)}
                            aria-label={`Remove ${product.productName}`}
                            className="grid w-8 h-8 place-items-center rounded-full text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <Link
                  href="/products"
                  className="group mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-stone-600 transition-colors hover:bg-white hover:text-[#1E4D38]"
                >
                  <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                  Continue shopping
                </Link>
              </section>

              {/* Summary — follows you down the page */}
              <aside className="lg:col-span-4 lg:sticky lg:top-28">
                <div className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] p-6 sm:p-7">
                  <h2 className="font-serif text-2xl text-stone-900">Order summary</h2>

                  <dl className="mt-5 space-y-3 text-sm text-stone-600">
                    <div className="flex justify-between">
                      <dt>
                        Subtotal ({totalCount} item{totalCount === 1 ? "" : "s"})
                      </dt>
                      <dd className="font-semibold text-stone-900">{price(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Delivery</dt>
                      <dd className={`font-semibold ${deliveryFee === 0 ? "text-[#1E4D38]" : "text-stone-900"}`}>
                        {deliveryFee === 0 ? "Free" : price(deliveryFee)}
                      </dd>
                    </div>
                  </dl>

                  {/* how close the order is to free delivery */}
                  <div className="mt-5">
                    <div className="flex items-center gap-2 text-xs text-stone-600">
                      <Truck className="h-4 w-4 text-[#1E4D38]" />
                      {freeDelivery ? (
                        <span>
                          <span className="font-semibold text-[#1E4D38]">Free delivery</span> applied to this order
                        </span>
                      ) : (
                        <span>
                          Add <span className="font-semibold text-stone-900">{price(toFree)}</span> more for free delivery
                        </span>
                      )}
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200/80">
                      <div
                        className="h-full rounded-full bg-[#1E4D38] transition-[width] duration-500"
                        style={{ width: `${freeDelivery ? 100 : freeProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex items-baseline justify-between border-t border-stone-300/50 pt-5">
                    <span className="text-sm font-semibold text-stone-700">Total</span>
                    <span className="text-3xl font-extrabold tracking-tight text-stone-900">{price(finalTotal)}</span>
                  </div>

                  <Link
                    href="/checkout"
                    className="group mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#1E4D38] py-3.5 text-sm sm:text-base font-bold text-white shadow-[0_14px_30px_-12px_rgba(30,77,56,0.7)] transition-all hover:bg-[#163C2B] active:scale-[0.98]"
                  >
                    Proceed to checkout
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>

                  <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] text-stone-500">
                    <li className="flex flex-col items-center gap-1.5">
                      <Leaf className="h-4 w-4 text-[#1E4D38]" />
                      Fresh picks
                    </li>
                    <li className="flex flex-col items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#1E4D38]" />
                      Secure payment
                    </li>
                    <li className="flex flex-col items-center gap-1.5">
                      <RotateCcw className="h-4 w-4 text-[#1E4D38]" />
                      Easy returns
                    </li>
                  </ul>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>

      <CinematicFooter />

      {/* Clear cart confirmation */}
      {showClearModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-stone-900/30 backdrop-blur-xs" onClick={() => setShowClearModal(false)} />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-sm rounded-[2rem] border border-stone-200/70 bg-[#FAF7F2] p-7 text-center shadow-2xl"
          >
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#F3EEE5] text-[#B4532A]">
              <Trash2 className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-serif text-2xl text-stone-900">Clear your cart?</h3>
            <p className="mt-1.5 text-sm text-stone-500">
              This removes all {lineItemCount} item{lineItemCount === 1 ? "" : "s"} from your basket.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowClearModal(false)}
                className="flex-1 rounded-full border border-stone-300 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:border-stone-400 cursor-pointer"
              >
                Keep them
              </button>
              <button
                onClick={() => {
                  clearCart();
                  setShowClearModal(false);
                }}
                className="flex-1 rounded-full bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 cursor-pointer"
              >
                Clear cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** a calm beige panel, matching the empty wishlist */
function EmptyCart() {
  return (
    <section className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] px-6 py-20 sm:py-24 text-center">
      <div className="mx-auto max-w-lg">
        <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#FAF7F2] shadow-sm">
          <ShoppingBag className="h-7 w-7 text-[#1E4D38]" />
        </span>
        <h2 className="font-serif text-4xl sm:text-5xl tracking-tight leading-[1.05] text-stone-900">
          Your basket is <span className="italic text-[#1E4D38]">empty.</span>
        </h2>
        <p className="mt-4 text-base text-stone-500 leading-relaxed">
          Fresh produce, pantry staples and everyday essentials are a tap away.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/products"
            className="group inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#163C2B]"
          >
            Start shopping
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/wishlist"
            className="inline-flex items-center rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-stone-400"
          >
            View wishlist
          </Link>
        </div>
      </div>
    </section>
  );
}
