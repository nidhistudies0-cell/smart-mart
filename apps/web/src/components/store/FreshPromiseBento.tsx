"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Truck, Smartphone, CreditCard, Landmark, Banknote } from "lucide-react";
import { gsap } from "gsap";
import { Product } from "@/types/store";
import SplitText from "@/components/ui/SplitText";
import { CountUp } from "@/components/ui/count-up";
import { useCart, FREE_DELIVERY_THRESHOLD } from "@/context/CartContext";

const formatRupees = (n: number) => `₹${Math.ceil(n).toLocaleString("en-IN")}`;

interface FreshPromiseBentoProps {
  products?: Product[];
  loading?: boolean;
  /** The catalog failed to load, so there is no stock count to show. */
  unavailable?: boolean;
}

const tileBase =
  // Hover lift uses the CSS `translate` property so it never fights GSAP's `transform` tween
  "relative overflow-hidden rounded-3xl border transition-[translate,box-shadow] duration-300 hover:[translate:0_-4px] hover:shadow-xl";

export function FreshPromiseBento({ products = [], loading = false, unavailable = false }: FreshPromiseBentoProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  // Free-delivery progress follows the shopper's cart
  const { items: cartItems, subtotal } = useCart();
  const hasCart = cartItems.length > 0;
  const remaining = Math.max(FREE_DELIVERY_THRESHOLD - subtotal, 0);
  const unlocked = hasCart && remaining === 0;
  const progress = hasCart ? Math.min(subtotal / FREE_DELIVERY_THRESHOLD, 1) : 1;

  const inStock = useMemo(() => products.filter((p) => (p.currentStock ?? 0) > 0), [products]);
  const categoryCount = useMemo(
    () => new Set(products.map((p) => p.categoryName).filter(Boolean)).size,
    [products]
  );
  // A few real product photos from different categories for the stock tile
  const thumbs = useMemo(() => {
    const seen = new Set<string>();
    const out: Product[] = [];
    for (const p of inStock) {
      if (!p.imageUrl || seen.has(p.categoryName ?? "")) continue;
      seen.add(p.categoryName ?? "");
      out.push(p);
      if (out.length === 5) break;
    }
    return out;
  }, [inStock]);

  // Reveal once, the first time the grid scrolls into view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-bento-tile]",
        { y: 56, opacity: 0, scale: 0.97 },
        { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: "power3.out", stagger: 0.09 }
      );
      gsap.fromTo(
        "[data-bento-bar]",
        { scaleX: 0 },
        { scaleX: 1, duration: 1.4, ease: "power2.out", delay: 0.5 }
      );
    }, el);
    return () => ctx.revert();
  }, [inView]);

  return (
    <section ref={sectionRef} className="py-12 sm:py-16">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-12 max-w-3xl mx-auto px-4">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            Why SmartMart
          </span>
          <SplitText
            tag="h2"
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-stone-900 tracking-tight leading-tight justify-center"
            effect="rise"
            hoverEffect="lift"
            splitType="chars"
            delay={30}
            duration={0.8}
          >
            <span>More Than Just a</span>{" "}
            <span className="text-[#215E3F] inline-block font-serif italic font-medium tracking-normal">Supermarket</span>
          </SplitText>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 lg:grid-rows-[minmax(230px,auto)_minmax(230px,auto)] gap-4 sm:gap-5">
          {/* 1. Hero tile: photo + promo */}
          <div
            data-bento-tile
            className={`${tileBase} group col-span-2 lg:row-span-2 min-h-[380px] sm:min-h-[440px] border-[#CBDCC4]/80 bg-stone-900`}
          >
            <Image
              src="/images/promo-vegetables.jpg"
              alt="Fresh carrots, tomatoes, broccoli and citrus on a linen cloth"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A1E]/95 via-[#0F2A1E]/45 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 space-y-4">
              <span className="block font-handwriting text-2xl sm:text-3xl text-[#F6C9A8] -rotate-3 origin-left select-none">
                fresh choices, every day
              </span>
              <h3 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.08]">
                Fresh essentials
                <br />
                for a better tomorrow
              </h3>
              <p className="text-sm sm:text-base text-white/80 max-w-md leading-relaxed">
                Groceries, household items and more across{" "}
                {loading || categoryCount === 0 ? "every" : categoryCount} aisles, priced for
                everyday shopping.
              </p>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm sm:text-base font-semibold text-[#1E4D38] bg-white hover:bg-[#EAF3E7] shadow-sm transition-colors group/cta"
              >
                <span>Shop now</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover/cta:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* 2. Delivery speed */}
          <div
            data-bento-tile
            className={`${tileBase} group col-span-2 sm:col-span-1 bg-[#1E4D38] border-[#1E4D38] text-white p-6 sm:p-7 flex flex-col justify-between`}
          >
            <div className="flex items-center gap-2 text-white/70 text-xs font-bold tracking-widest uppercase">
              <Truck className="w-4 h-4" aria-hidden="true" />
              Delivery
            </div>
            <div>
              <p className="text-sm text-white/70">At your door in</p>
              <p className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-none mt-1">
                1 day
              </p>
            </div>
            {/* Road with a truck that drives across on hover */}
            <div className="relative h-6 mt-4" aria-hidden="true">
              <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-white/25" />
              <Truck className="absolute top-0 left-0 w-6 h-6 text-[#F6C9A8] transition-[left] duration-[1400ms] ease-in-out group-hover:left-[calc(100%-1.5rem)]" />
            </div>
          </div>

          {/* 3. Live stock count */}
          <div
            data-bento-tile
            className={`${tileBase} col-span-2 sm:col-span-1 bg-white border-stone-200/80 p-6 sm:p-7 flex flex-col justify-between`}
          >
            <span className="text-xs font-bold tracking-widest uppercase text-stone-500">
              In stock right now
            </span>
            <div>
              <p className="text-5xl sm:text-6xl font-extrabold tracking-tight text-stone-900 leading-none">
                {unavailable ? "—" : inView && !loading ? <CountUp to={inStock.length} /> : "0"}
              </p>
              <p className="text-sm text-stone-500 mt-1">items ready to ship</p>
            </div>
            <div className="flex -space-x-3 mt-4">
              {thumbs.map((p) => (
                <div
                  key={p.productId}
                  className="relative w-11 h-11 rounded-full overflow-hidden ring-2 ring-white bg-stone-100 transition-transform hover:-translate-y-1 hover:z-10"
                  title={p.productName}
                >
                  <Image src={p.imageUrl} alt={p.productName} fill sizes="44px" className="object-cover" />
                </div>
              ))}
            </div>
          </div>

          {/* 4. Free delivery threshold */}
          <div
            data-bento-tile
            className={`${tileBase} col-span-2 sm:col-span-1 bg-[#FBEBDD] border-[#F3D6BE] p-6 sm:p-7 flex flex-col justify-between`}
          >
            <span className="text-xs font-bold tracking-widest uppercase text-[#9A4E22]">
              Free delivery
            </span>
            <div>
              {hasCart && !unlocked ? (
                <>
                  <p className="text-sm text-[#9A4E22]/80">Add just</p>
                  <p className="text-5xl sm:text-6xl font-extrabold tracking-tight text-[#712B13] leading-none mt-1">
                    {formatRupees(remaining)}
                  </p>
                  <p className="text-sm text-[#9A4E22]/80 mt-1">more for free delivery</p>
                </>
              ) : unlocked ? (
                <>
                  <p className="text-sm text-[#9A4E22]/80">Your basket has</p>
                  <p className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#712B13] leading-none mt-1">
                    Free delivery
                  </p>
                  <p className="text-sm text-[#9A4E22]/80 mt-1">unlocked on this order</p>
                </>
              ) : (
                <>
                  <p className="text-sm text-[#9A4E22]/80">On orders over</p>
                  <p className="text-5xl sm:text-6xl font-extrabold tracking-tight text-[#712B13] leading-none mt-1">
                    {formatRupees(FREE_DELIVERY_THRESHOLD)}
                  </p>
                </>
              )}
            </div>
            <div className="mt-4">
              <div
                className="h-2.5 rounded-full bg-white/70 overflow-hidden"
                role={hasCart ? "progressbar" : undefined}
                aria-label={hasCart ? "Progress towards free delivery" : undefined}
                aria-valuemin={hasCart ? 0 : undefined}
                aria-valuemax={hasCart ? FREE_DELIVERY_THRESHOLD : undefined}
                aria-valuenow={hasCart ? Math.min(Math.round(subtotal), FREE_DELIVERY_THRESHOLD) : undefined}
              >
                {/* Width tracks the cart; GSAP only animates scaleX on first reveal */}
                <div
                  data-bento-bar
                  className="h-full origin-left rounded-full bg-[#E8916A] transition-[width] duration-700 ease-out"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <p className="text-xs text-[#9A4E22] mt-2 font-medium">
                {!hasCart ? (
                  <>Fill your basket, delivery&apos;s on us</>
                ) : unlocked ? (
                  <>Nice, no delivery fee on this order</>
                ) : (
                  <>
                    {formatRupees(subtotal)} of {formatRupees(FREE_DELIVERY_THRESHOLD)} ·{" "}
                    <Link href="/cart" className="underline underline-offset-2 hover:text-[#712B13]">
                      View cart
                    </Link>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* 5. Secure payments */}
          <div
            data-bento-tile
            className={`${tileBase} col-span-2 sm:col-span-1 bg-[#EAF3E7] border-[#D5E5D1] p-6 sm:p-7 flex flex-col justify-between`}
          >
            <span className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#1E4D38]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Secure payments
            </span>
            <p className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight leading-snug">
              Pay the way you like, safely
            </p>
            <ul className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold text-[#1E4D38]">
              {[
                { icon: Smartphone, label: "UPI" },
                { icon: CreditCard, label: "Cards" },
                { icon: Landmark, label: "Net banking" },
                { icon: Banknote, label: "Cash on delivery" },
              ].map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-1.5 rounded-xl bg-white/70 px-2.5 py-2"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="leading-tight">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
