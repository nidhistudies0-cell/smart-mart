"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ArrowLeft, ArrowRight, Heart, Plus, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Navbar } from "@/components/store/Navbar";
import { ProductCard } from "@/components/store/ProductCard";
import { CinematicFooter } from "@/components/ui/motion-footer";
import SplitText from "@/components/ui/SplitText";
import ConfirmModal from "@/components/ui/confirm-modal";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import { useCatalog } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { Product } from "@/types/store";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Flip);
}

/** with this many saved items or fewer, a "pairs well with" panel fills the row */
const SUGGEST_UP_TO = 3;
/** category chips appear once the list is this long (and spans 2+ categories) */
const CHIPS_FROM = 5;
const LEAVE_MS = 350;

const price = (n: number) => formatINR(n).replace(/\.00$/, "");
const inStock = (p: Product) => (p.currentStock ?? 0) > 0;
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Leaving = { product: Product; index: number };

export default function WishlistPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const { wishlistItems, wishlistCount, clearWishlist } = useWishlist();
  const { addToCart, addManyToCart } = useCart();
  const { products: catalog } = useCatalog();
  const [filter, setFilter] = useState("All");
  const [confirmClear, setConfirmClear] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  /* ---------- removed cards shrink away, then the rest slide over ---------- */

  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const [prevItems, setPrevItems] = useState(wishlistItems);
  if (prevItems !== wishlistItems) {
    // (adjusting state while rendering: keeps a removed card on screen with no flicker)
    const gone = prevItems
      .map((product, index) => ({ product, index }))
      .filter(({ product }) => !wishlistItems.some((w) => w.productId === product.productId));
    setPrevItems(wishlistItems);
    if (gone.length && !prefersReducedMotion()) setLeaving((l) => [...l, ...gone]);
  }

  const flipState = useRef<Flip.FlipState | null>(null);
  useEffect(() => {
    if (!leaving.length) return;
    const ids = leaving.map((l) => l.product.productId);
    const timer = window.setTimeout(() => {
      if (gridRef.current) flipState.current = Flip.getState(gridRef.current.querySelectorAll("[data-wish-card]"));
      setLeaving((l) => l.filter((x) => !ids.includes(x.product.productId)));
    }, LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state || !gridRef.current) return;
    flipState.current = null;
    Flip.from(state, {
      targets: gridRef.current.querySelectorAll("[data-wish-card]"),
      duration: 0.5,
      ease: "power3.inOut",
    });
  }, [leaving]);

  /* ---------- what to show ---------- */

  const categories = useMemo(
    () => Array.from(new Set(wishlistItems.map((p) => p.categoryName).filter(Boolean) as string[])),
    [wishlistItems]
  );
  const showChips = wishlistCount >= CHIPS_FROM && categories.length > 1;
  const activeFilter = showChips && categories.includes(filter) ? filter : "All";
  const matches = (p: Product) => activeFilter === "All" || p.categoryName === activeFilter;

  const shown = useMemo(() => {
    const list: { product: Product; leaving: boolean }[] = wishlistItems.map((product) => ({ product, leaving: false }));
    for (const l of [...leaving].sort((a, b) => a.index - b.index)) {
      list.splice(Math.min(l.index, list.length), 0, { product: l.product, leaving: true });
    }
    return list.filter(({ product }) => matches(product));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wishlistItems, leaving, activeFilter]);

  const addAllTotal = wishlistItems.filter(inStock).reduce((sum, p) => sum + p.price, 0);
  const anyInStock = wishlistItems.some(inStock);

  // a few in-stock picks from the same categories, for short wishlists
  const suggestions = useMemo(() => {
    if (wishlistCount === 0 || wishlistCount > SUGGEST_UP_TO) return [];
    const saved = new Set(wishlistItems.map((p) => p.productId));
    const pool = catalog.filter((p) => inStock(p) && !saved.has(p.productId));
    const same = pool.filter((p) => p.categoryName && categories.includes(p.categoryName));
    const rest = pool.filter((p) => !same.includes(p)).sort((a, b) => Number(!!b.isPopular) - Number(!!a.isPopular));
    return [...same, ...rest].slice(0, 4);
  }, [catalog, wishlistItems, wishlistCount, categories]);

  /* ---------- cards rise in, like Popular Picks ---------- */

  const hasCards = wishlistCount > 0;
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !hasCards || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-wish-card]",
        { y: 48, opacity: 0, rotate: 1.5 },
        { y: 0, opacity: 1, rotate: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 }
      );
    }, grid);
    return () => ctx.revert();
  }, [hasCards, activeFilter]);

  // Switching category can shrink the grid a lot; if the user is scrolled down
  // they'd land on the footer. Bring the first row back under the sticky toolbar.
  const filterMounted = useRef(false);
  useEffect(() => {
    if (!filterMounted.current) {
      filterMounted.current = true;
      return;
    }
    const grid = gridRef.current;
    if (grid && grid.getBoundingClientRect().top < 160) {
      grid.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [activeFilter]);

  useEffect(() => {
    if (!sessionLoading && !session?.user) router.push("/login");
  }, [session, sessionLoading, router]);

  if (sessionLoading || !session?.user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2]">
        <div className="w-8 h-8 border-3 border-[#1E4D38] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const compact = wishlistCount <= SUGGEST_UP_TO && suggestions.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <Navbar />

      <main className="flex-1 pt-8 sm:pt-12 pb-20 sm:pb-28">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-14">
          {/* Header — same voice as the landing sections */}
          <header className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
            <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
              Saved for later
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
              <span className="text-[#215E3F] inline-block font-serif italic font-medium tracking-normal">Wishlist</span>
            </SplitText>
            <p className="mt-3 text-sm sm:text-base text-stone-500">
              {wishlistCount === 0
                ? "Nothing saved yet."
                : `${wishlistCount} favourite${wishlistCount === 1 ? "" : "s"} waiting for you.`}
            </p>
          </header>

          {wishlistCount > 0 && (
            /* Toolbar — follows you down the page */
            <div className="sticky top-20 z-30 mb-8 sm:mb-10">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 rounded-[1.75rem] border border-stone-200/80 bg-[#FAF7F2]/85 p-2 shadow-[0_12px_30px_-18px_rgba(24,32,27,0.35)] backdrop-blur-md">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-600 transition-colors hover:bg-white hover:text-[#1E4D38]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Continue shopping</span>
                  <span className="sm:hidden">Shop</span>
                </Link>

                {showChips && (
                  <div
                    role="tablist"
                    aria-label="Filter your wishlist by category"
                    className="order-last w-full flex gap-2 overflow-x-auto no-scrollbar px-1 pb-1 lg:order-none lg:w-auto lg:flex-1 lg:pb-0"
                  >
                    {["All", ...categories].map((name) => {
                      const active = name === activeFilter;
                      return (
                        <button
                          key={name}
                          role="tab"
                          aria-selected={active}
                          onClick={() => setFilter(name)}
                          className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all duration-300 cursor-pointer ${
                            active
                              ? "bg-[#1E4D38] border-[#1E4D38] text-white shadow-md scale-[1.03]"
                              : "bg-white border-stone-200 text-stone-600 hover:border-[#1E4D38]/40 hover:text-[#1E4D38]"
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium text-stone-500 transition-colors hover:bg-white hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Clear</span>
                  </button>
                  <button
                    onClick={() => addManyToCart(wishlistItems)}
                    disabled={!anyInStock}
                    className="group inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-5 sm:px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-[0_14px_30px_-12px_rgba(30,77,56,0.7)] transition-all hover:bg-[#163C2B] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <span>Add all to cart</span>
                    {anyInStock && <span className="text-[#D2E878]">· {price(addAllTotal)}</span>}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {wishlistCount === 0 && leaving.length === 0 ? (
            <EmptyWishlist />
          ) : (
            <div className={compact ? "grid gap-6 lg:grid-cols-12 lg:gap-8 items-start" : ""}>
              <div
                ref={gridRef}
                className={
                  "scroll-mt-40 " +
                  (compact
                    ? `lg:col-span-7 grid gap-4 sm:gap-6 grid-cols-2 ${wishlistCount >= 3 ? "sm:grid-cols-3" : ""}`
                    : "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6")
                }
              >
                {shown.map(({ product, leaving: isLeaving }) => (
                  <div
                    key={product.productId}
                    data-wish-card={isLeaving ? undefined : ""}
                    className={isLeaving ? "wish-leave" : undefined}
                  >
                    <ProductCard product={product} viewMode="grid" />
                  </div>
                ))}
              </div>

              {compact && <PairsWell products={suggestions} onAdd={(p) => addToCart(p, 1)} />}
            </div>
          )}
        </div>
      </main>

      <CinematicFooter />

      <ConfirmModal
        isOpen={confirmClear}
        title="Clear your wishlist?"
        description={`This removes all ${wishlistCount} saved item${wishlistCount === 1 ? "" : "s"}. You can undo it from the popup right after.`}
        confirmText="Clear wishlist"
        cancelText="Keep them"
        confirmVariant="danger"
        onConfirm={() => {
          setConfirmClear(false);
          clearWishlist();
        }}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  );
}

/** a quiet beige panel with a few picks that go with the saved items */
function PairsWell({ products, onAdd }: { products: Product[]; onAdd: (p: Product) => void }) {
  return (
    <aside className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] p-6 sm:p-7 lg:col-span-5">
      <span className="text-xs font-bold tracking-widest uppercase text-stone-500">You might also like</span>
      <h2 className="mt-2 font-serif text-2xl sm:text-3xl leading-tight text-stone-900">
        Pairs well with <span className="italic text-[#1E4D38]">your picks</span>
      </h2>

      <ul className="mt-5 divide-y divide-stone-200/80">
        {products.map((p) => (
          <li key={p.productId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <Link href={`/products/${p.productId}`} className="group flex min-w-0 flex-1 items-center gap-3">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#FAF7F2]">
                {p.imageUrl && <Image src={p.imageUrl} alt={p.productName} fill sizes="48px" className="object-cover" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-stone-900 group-hover:text-[#1E4D38]">
                  {p.productName}
                </span>
                <span className="block text-xs text-stone-500">{price(p.price)}</span>
              </span>
            </Link>
            <button
              onClick={() => onAdd(p)}
              aria-label={`Add ${p.productName} to cart`}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-stone-300 text-stone-700 transition-colors hover:border-[#1E4D38] hover:bg-[#1E4D38] hover:text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>

      <Link
        href="/products"
        className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D38]"
      >
        Browse all products
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </aside>
  );
}

/** a calm beige panel inviting the shopper to start saving */
function EmptyWishlist() {
  return (
    <section className="rounded-[2rem] border border-stone-200/70 bg-[#F3EEE5] px-6 py-20 sm:py-24 text-center">
      <div className="mx-auto max-w-lg">
        <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#FAF7F2] shadow-sm">
          <Heart className="h-7 w-7 text-[#1E4D38]" />
        </span>
        <h2 className="font-serif text-4xl sm:text-5xl tracking-tight leading-[1.05] text-stone-900">
          Save what you <span className="italic text-[#1E4D38]">love.</span>
        </h2>
        <p className="mt-4 text-base text-stone-500 leading-relaxed">
          Tap the heart on any product and it&apos;ll wait for you here.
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
            href="/#categories"
            className="inline-flex items-center rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-stone-400"
          >
            Browse categories
          </Link>
        </div>
      </div>
    </section>
  );
}
