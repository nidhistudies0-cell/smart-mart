"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import { Product } from "@/types/store";
import { ProductCard } from "./ProductCard";
import SplitText from "@/components/ui/SplitText";
import { fetchBestSellers } from "@/lib/catalog";

interface FeaturedProductsProps {
  products?: Product[];
  onAddToCart?: (product: Product) => void;
  onToggleFavorite?: (product: Product, isFav: boolean) => void;
  onViewAllClick?: () => void;
  loading?: boolean;
}

const ALL = "All";
const RAIL_SIZE = 12;
const MAX_CHIPS = 6;
const AUTO_ADVANCE_MS = 3800;
// How many of the top-ranked sellers get the "Best seller" badge
const BADGE_COUNT = 5;

// "All" leads with the most appetizing aisles; household, personal care and raw
// meat still appear, just later in the rail.
const CATEGORY_PRIORITY = [
  "Fruits & Vegetables",
  "Snacks",
  "Dairy & Bakery",
  "Beverages",
  "Breakfast & Cereals",
  "Dry Fruits & Chocolates",
  "Staples & Grains",
  "Spices & Masalas",
  "Frozen Foods",
  "Meat, Fish & Eggs",
  "Personal Care",
  "Household Essentials",
];
const priorityOf = (name: string) => {
  const i = CATEGORY_PRIORITY.indexOf(name);
  return i === -1 ? CATEGORY_PRIORITY.length : i;
};

// Stable pseudo-shuffle so the picks look curated rather than alphabetical,
// but don't change between renders.
const mix = (id: number) => (id * 2654435761) % 4294967296;

function pickFeatured(
  products: Product[],
  category: string,
  rankById: Map<number, number>
): Product[] {
  const inCategory =
    category === ALL ? products : products.filter((p) => p.categoryName === category);

  // Real best sellers lead the rail, in rank order…
  const sellers = inCategory
    .filter((p) => rankById.has(p.productId))
    .sort((a, b) => rankById.get(a.productId)! - rankById.get(b.productId)!);
  // …then the curated mix fills the rest.
  const rest = inCategory.filter((p) => !rankById.has(p.productId));
  return [...sellers, ...curatedMix(rest, category)].slice(0, RAIL_SIZE);
}

function curatedMix(products: Product[], category: string): Product[] {
  const sorted = [...products].sort((a, b) => mix(a.productId) - mix(b.productId));
  if (category !== ALL) return sorted.slice(0, RAIL_SIZE);
  // Round-robin across categories so "All" shows a varied basket.
  const buckets = new Map<string, Product[]>();
  for (const p of sorted) {
    const key = p.categoryName ?? "Other";
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(p);
  }
  const queues = [...buckets.entries()]
    .sort(([a], [b]) => priorityOf(a) - priorityOf(b))
    .map(([, items]) => items);
  const out: Product[] = [];
  while (out.length < RAIL_SIZE && queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();
      if (next) out.push(next);
      if (out.length === RAIL_SIZE) break;
    }
  }
  return out;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function FeaturedProducts({
  products = [],
  loading = false,
  onAddToCart,
  onToggleFavorite,
}: FeaturedProductsProps) {
  const [category, setCategory] = useState(ALL);
  const [inView, setInView] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  // Chips: the categories with the most products.
  const chips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      if (p.categoryName) counts.set(p.categoryName, (counts.get(p.categoryName) ?? 0) + 1);
    }
    const top = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_CHIPS)
      .map(([name]) => name);
    return [ALL, ...top];
  }, [products]);

  // productId -> rank (0 = best). Empty until loaded, or if the request fails.
  const [rankById, setRankById] = useState<Map<number, number>>(() => new Map());
  useEffect(() => {
    let active = true;
    fetchBestSellers(RAIL_SIZE)
      .then((rows) => {
        if (active) setRankById(new Map(rows.map((r, i) => [r.productId, i])));
      })
      .catch(() => {
        /* fall back to the curated mix */
      });
    return () => {
      active = false;
    };
  }, []);

  const picks = useMemo(
    () => pickFeatured(products, category, rankById),
    [products, category, rankById]
  );

  // Only animate / auto-advance while the section is on screen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Cards rise in on first view and again whenever the filter changes.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || !inView || picks.length === 0) return;
    rail.scrollTo({ left: 0 });
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-featured-card]",
        { y: 48, opacity: 0, rotate: 1.5 },
        { y: 0, opacity: 1, rotate: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 }
      );
    }, rail);
    return () => ctx.revert();
  }, [picks, inView]);

  const scrollByCard = (dir: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    const card = rail.querySelector<HTMLElement>("[data-featured-card]");
    const step = card ? card.offsetWidth + 20 : rail.clientWidth * 0.8;
    const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    if (dir === 1 && atEnd) rail.scrollTo({ left: 0, behavior: "smooth" });
    else rail.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  // Gentle auto-advance; pauses on hover, focus or touch.
  useEffect(() => {
    if (!inView || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      if (!pausedRef.current) scrollByCard(1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [inView, picks]);

  const updateProgress = () => {
    const rail = railRef.current;
    const bar = progressRef.current;
    if (!rail || !bar) return;
    const max = rail.scrollWidth - rail.clientWidth;
    const visible = rail.scrollWidth ? rail.clientWidth / rail.scrollWidth : 1;
    const ratio = max > 0 ? rail.scrollLeft / max : 0;
    bar.style.width = `${Math.max(visible, 0.08) * 100}%`;
    bar.style.transform = `translateX(${ratio * (1 / Math.max(visible, 0.08) - 1) * 100}%)`;
  };

  useEffect(updateProgress, [picks]);

  const pause = () => (pausedRef.current = true);
  const resume = () => (pausedRef.current = false);

  return (
    <section ref={sectionRef} id="products" className="pt-10 pb-12 sm:pt-12 sm:pb-16 overflow-hidden">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="relative text-center mb-8 sm:mb-10 max-w-3xl mx-auto px-4">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            Featured Products
          </span>
          <div>
            <SplitText
              tag="h2"
              className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-stone-900 tracking-tight leading-tight justify-center"
              effect="rise"
              hoverEffect="lift"
              splitType="chars"
              delay={30}
              duration={0.8}
            >
              <span>Popular Picks</span>{" "}
              <span className="text-[#215E3F] inline-block font-serif italic font-medium tracking-normal">for You</span>
            </SplitText>
          </div>
        </div>

        {/* Category chips + rail controls */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:justify-between mb-6 sm:mb-8">
          <div
            role="tablist"
            aria-label="Filter popular picks by category"
            className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
          >
            {chips.map((name) => {
              const active = name === category;
              return (
                <button
                  key={name}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(name)}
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

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href={category === ALL ? "/products" : `/products?category=${encodeURIComponent(category)}`}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-stone-700 hover:text-[#1E4D38] group transition-colors mr-2"
            >
              <span>{category === ALL ? "View all products" : `View all ${category}`}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <button
              type="button"
              aria-label="Previous products"
              onClick={() => scrollByCard(-1)}
              className="hidden sm:flex w-10 h-10 rounded-full border border-stone-300 bg-white items-center justify-center text-stone-700 hover:bg-[#1E4D38] hover:border-[#1E4D38] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next products"
              onClick={() => scrollByCard(1)}
              className="hidden sm:flex w-10 h-10 rounded-full border border-stone-300 bg-white items-center justify-center text-stone-700 hover:bg-[#1E4D38] hover:border-[#1E4D38] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!loading && picks.length === 0 && (
          <p className="text-center text-sm text-stone-500 py-8">No products available yet.</p>
        )}
        {loading && (
          <p className="text-center text-sm text-stone-500 py-8">Loading products...</p>
        )}

        {/* Scrolling rail */}
        <div
          ref={railRef}
          onScroll={updateProgress}
          onPointerEnter={pause}
          onPointerLeave={resume}
          onFocus={pause}
          onBlur={resume}
          onTouchStart={pause}
          className="flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pt-2 pb-4"
        >
          {picks.map((product) => (
            <div
              key={product.productId}
              data-featured-card
              className="snap-start shrink-0 w-[68%] sm:w-[calc((100%-2*1.25rem)/3)] lg:w-[calc((100%-3*1.25rem)/4)] xl:w-[calc((100%-4*1.25rem)/5)]"
            >
              <ProductCard
                product={product}
                onAddToCart={onAddToCart}
                onToggleFavorite={onToggleFavorite}
                badge={(rankById.get(product.productId) ?? Infinity) < BADGE_COUNT ? "Best seller" : undefined}
              />
            </div>
          ))}
        </div>

        {/* Progress track */}
        {picks.length > 0 && (
          <div className="mt-4 h-1 w-full max-w-xs mx-auto rounded-full bg-stone-200 overflow-hidden">
            <div
              ref={progressRef}
              className="h-full rounded-full bg-[#1E4D38] transition-transform duration-200 ease-out"
            />
          </div>
        )}
      </div>
    </section>
  );
}
