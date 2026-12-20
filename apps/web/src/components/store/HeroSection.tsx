"use client";

import React, { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Lock, Package, Plus, Truck } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Category, Product } from "@/types/store";
import { PLACEHOLDER_IMAGE } from "@/lib/product-mapper";
import { formatINR } from "@/lib/format";
import { RotatingText } from "@/components/ui/rotating-text";
import { CountUp } from "@/components/ui/count-up";
import { InteractiveGrid } from "@/components/ui/interactive-grid";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/** Same query as `.hero-curtain` in globals.css: pin + snap only where the hero fits in one screen. */
const CURTAIN_QUERY = "(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)";

interface HeroSectionProps {
  products: Product[];
  categories: Category[];
  loading?: boolean;
  /** The catalog failed to load, so there is no stock count to show. */
  unavailable?: boolean;
  onAddToCart?: (product: Product) => void;
}

/** In-stock products with a real photo, one per category first, up to `limit`. */
function pickShowcase(products: Product[], limit = 3): Product[] {
  const candidates = products.filter(
    (p) => (p.currentStock ?? 0) > 0 && p.imageUrl !== PLACEHOLDER_IMAGE
  );
  const picked: Product[] = [];
  const seen = new Set<number>();
  for (const p of candidates) {
    if (picked.length >= limit) break;
    if (seen.has(p.categoryId)) continue;
    seen.add(p.categoryId);
    picked.push(p);
  }
  for (const p of candidates) {
    if (picked.length >= limit) break;
    if (!picked.includes(p)) picked.push(p);
  }
  return picked;
}

/** Where each floating tag sits around the arch, plus its float delay. */
const TAG_SLOTS = [
  "flex top-[8%] -left-6 sm:-left-14 [animation-delay:0s]",
  "flex top-[46%] -right-5 sm:-right-12 [animation-delay:-2s]",
  "hidden sm:flex bottom-[6%] -left-8 [animation-delay:-4s]",
];

function PriceTag({
  product,
  className,
  onAddToCart,
}: {
  product: Product;
  className: string;
  onAddToCart?: (p: Product) => void;
}) {
  return (
    <div
      className={`absolute z-20 items-center gap-2.5 rounded-2xl bg-[#FAF7F2] p-1.5 pr-2 text-stone-900 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)] animate-forest-float ${className}`}
    >
      <Link href={`/products/${product.productId}`} className="flex min-w-0 items-center gap-2.5">
        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F1ECE2]">
          <Image src={product.imageUrl} alt="" fill sizes="44px" className="object-contain p-1" />
        </span>
        <span className="min-w-0">
          <span className="block max-w-[110px] truncate text-[13px] font-semibold leading-tight">
            {product.productName}
          </span>
          <span className="block font-serif text-[15px] font-bold text-[#1E4D38]">
            {formatINR(product.price).replace(/\.00$/, "")}
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={() => onAddToCart?.(product)}
        aria-label={`Add ${product.productName} to cart`}
        className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#1E4D38] text-white transition-colors hover:bg-[#163C2B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D38]"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function HeroSection({ products, categories, loading = false, unavailable = false, onAddToCart }: HeroSectionProps) {
  const showcase = useMemo(() => pickShowcase(products), [products]);
  const inStockCount = products.filter((p) => (p.currentStock ?? 0) > 0).length;
  const categoryNames = categories.map((c) => c.categoryName);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Block scroll: the cream content slides over the pinned hero, the hero recedes,
  // and the page glides to whichever end (hero or categories) you were heading for.
  useEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;
    if (!section || !content) return;

    const mm = gsap.matchMedia();
    mm.add(CURTAIN_QUERY, () => {
      const range = () => section.offsetHeight;

      gsap.to(content, {
        scale: 0.92,
        yPercent: -6,
        opacity: 0.25,
        ease: "none",
        scrollTrigger: { start: 0, end: range, scrub: 0.6, invalidateOnRefresh: true },
      });

      // The cream dome flattens as it reaches the top, so no hero shows at its corners.
      const cover = document.querySelector<HTMLElement>(".hero-curtain-cover");
      if (cover) {
        gsap.fromTo(
          cover,
          { borderTopLeftRadius: "50% 6rem", borderTopRightRadius: "50% 6rem" },
          {
            borderTopLeftRadius: "50% 0rem",
            borderTopRightRadius: "50% 0rem",
            ease: "power1.in",
            scrollTrigger: { start: 0, end: range, scrub: 0.6, invalidateOnRefresh: true },
          }
        );
      }

      ScrollTrigger.create({
        start: 0,
        end: range,
        invalidateOnRefresh: true,
        snap: {
          snapTo: [0, 1],
          directional: true,
          delay: 0.05,
          duration: { min: 0.5, max: 0.9 },
          ease: "power3.inOut",
        },
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={sectionRef} className="forest-theme hero-curtain relative w-full min-h-[100svh] overflow-hidden">
      {/* Ambient light and pointer-reactive grid (mirrors the footer) */}
      <div className="forest-aurora absolute left-[60%] top-1/2 h-[70vh] w-[70vw] -translate-x-1/2 -translate-y-1/2 animate-forest-breathe rounded-[50%] blur-[80px] pointer-events-none" />
      <InteractiveGrid
        cellSize={60}
        className="text-[var(--forest-primary-soft)] [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_75%,transparent)]"
      />

      <div
        ref={contentRef}
        className="relative z-10 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pt-32 pb-28 lg:pt-28 lg:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-20 lg:gap-10 items-center min-h-[100svh] origin-center will-change-transform"
      >
        {/* Left: headline, actions, reasons to shop */}
        <div className="lg:col-span-7 space-y-8">
          <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl xl:text-[5.5rem] font-normal tracking-tight leading-[1.02] forest-text-glow">
            Good food.
            <br />
            <span className="italic text-[var(--forest-primary-soft)]">Better days.</span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-[var(--forest-muted)] max-w-xl leading-relaxed">
            Fresh{" "}
            {categoryNames.length > 0 ? (
              <RotatingText words={categoryNames} className="font-semibold text-[var(--forest-fg)]" />
            ) : (
              <span className="font-semibold text-[var(--forest-fg)]">groceries</span>
            )}{" "}
            and everyday essentials, delivered to your door.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/products"
              className="forest-pill-solid inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm sm:text-base font-bold group"
            >
              Start shopping
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/#categories"
              className="forest-glass-pill inline-flex items-center rounded-full px-7 py-3.5 text-sm sm:text-base font-semibold"
            >
              Browse categories
            </Link>
          </div>

          {/* Reasons to shop: delivery rule matches CartContext, stock count is live */}
          <ul className="flex flex-wrap gap-x-7 gap-y-3 pt-2 text-sm text-[var(--forest-muted)]">
            <li className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[var(--forest-primary-soft)]" aria-hidden="true" />
              Free delivery over ₹1,000
            </li>
            {!unavailable && (
            <li className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[var(--forest-primary-soft)]" aria-hidden="true" />
              <span>
                <span className="font-semibold text-[var(--forest-fg)]">
                  {loading ? "—" : <CountUp to={inStockCount} />}
                </span>{" "}
                items in stock now
              </span>
            </li>
            )}
            <li className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[var(--forest-primary-soft)]" aria-hidden="true" />
              Secure payments
            </li>
          </ul>
        </div>

        {/* Right: arch-framed photo with floating price tags */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-[72%] max-w-[380px] sm:w-[340px] lg:w-[min(100%,calc((100svh-15rem)*0.8))]">
            {/* Handwritten note */}
            <div
              className="absolute -top-14 right-0 sm:-right-6 z-20 flex items-end gap-1 font-handwriting text-2xl sm:text-[1.75rem] text-[#E8916A] -rotate-6 pointer-events-none select-none"
              aria-hidden="true"
            >
              picked fresh today
              <svg viewBox="0 0 40 40" className="h-8 w-8 translate-y-6 rotate-[20deg]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6 C 20 8, 30 18, 30 32" />
                <path d="M24 27 L 30 33 L 35 26" />
              </svg>
            </div>

            {/* Arch frame */}
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-[2rem] ring-1 ring-white/15 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]">
              <Image
                src="/images/hero-groceries.jpg"
                alt="A cloth tote bag filled with fresh bread, kale, broccoli, peppers and tomatoes"
                fill
                loading="eager"
                fetchPriority="high"
                sizes="(min-width: 1024px) 380px, 75vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E2619]/35 via-transparent to-transparent" />
            </div>

            {/* Arch outline echo */}
            <div
              className="absolute -inset-3 rounded-t-full rounded-b-[2.4rem] border border-[var(--forest-border)] pointer-events-none"
              aria-hidden="true"
            />

            {loading
              ? TAG_SLOTS.map((slot, i) => (
                  <div key={i} className={`absolute h-14 w-48 rounded-2xl bg-white/10 animate-pulse ${slot}`} aria-hidden="true" />
                ))
              : showcase.map((p, i) => (
                  <PriceTag key={p.productId} product={p} className={TAG_SLOTS[i]} onAddToCart={onAddToCart} />
                ))}
          </div>
        </div>
      </div>

    </section>
  );
}
