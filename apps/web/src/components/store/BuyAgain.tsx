"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { gsap } from "gsap";
import { Product } from "@/types/store";
import { authClient } from "@/lib/auth-client";
import { fetchApi } from "@/lib/api";
import SplitText from "@/components/ui/SplitText";
import { ProductCard } from "./ProductCard";

interface BuyAgainRow {
  productId: number;
  lastOrderedAt: string;
  timesOrdered: number;
}

interface BuyAgainProps {
  /** Full active catalog, used to look up product details by id */
  products?: Product[];
  onAddToCart?: (product: Product) => void;
  onToggleFavorite?: (product: Product, isFav: boolean) => void;
}

const MAX_ITEMS = 12;

const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/**
 * "Buy again" row for signed-in shoppers: things they've ordered before,
 * most recent first, each one tap away from the cart. Renders nothing for
 * guests or shoppers without past orders.
 */
export function BuyAgain({ products = [], onAddToCart, onToggleFavorite }: BuyAgainProps) {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  const [rows, setRows] = useState<BuyAgainRow[]>([]);
  const [rowsFor, setRowsFor] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchApi<BuyAgainRow[]>(`/api/orders/buy-again?limit=${MAX_ITEMS}`)
      .then((data) => {
        if (!active) return;
        setRows(data);
        setRowsFor(userId);
      })
      .catch(() => {
        /* no row if this fails */
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const items = useMemo(() => {
    // Ignore rows fetched for a previous account
    if (!userId || rowsFor !== userId) return [];
    const byId = new Map(products.map((p) => [p.productId, p]));
    const list = rows
      .map((r) => ({ row: r, product: byId.get(r.productId) }))
      .filter((x): x is { row: BuyAgainRow; product: Product } => Boolean(x.product));
    // Keep recency order, but put anything out of stock at the end
    return [
      ...list.filter((x) => (x.product.currentStock ?? 0) > 0),
      ...list.filter((x) => (x.product.currentStock ?? 0) <= 0),
    ];
  }, [rows, rowsFor, userId, products]);

  // Cards rise in, one after another, the first time the row scrolls into view
  const listRef = useRef<HTMLUListElement>(null);
  const scrollBy = (dir: 1 | -1) => {
    const list = listRef.current;
    const card = list?.querySelector<HTMLElement>("li");
    if (!list) return;
    list.scrollBy({ left: dir * (card ? card.offsetWidth + 20 : list.clientWidth * 0.8), behavior: "smooth" });
  };
  const hasItems = items.length > 0;
  useEffect(() => {
    const list = listRef.current;
    if (!list || !hasItems) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.set(list.children, { y: 36, opacity: 0, scale: 0.96 });
    let ctx: gsap.Context | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        ctx = gsap.context(() => {
          gsap.to(list.children, {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.7,
            ease: "back.out(1.4)",
            stagger: 0.08,
            clearProps: "transform,opacity",
          });
        }, list);
      },
      { threshold: 0.3 }
    );
    io.observe(list);
    return () => {
      io.disconnect();
      ctx?.revert();
    };
  }, [hasItems]);

  if (!hasItems) return null;

  const firstName = session?.user?.name?.split(" ")[0];

  return (
    <section id="buy-again" aria-label="Buy it again" className="pt-10 pb-6 sm:pt-14 sm:pb-8">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header (same pattern as the other home sections) */}
        <div className="text-center mb-3 sm:mb-4 max-w-3xl mx-auto px-4">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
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
            <span>Buy It</span>{" "}
            <span className="text-[#215E3F] inline-block font-serif italic font-medium tracking-normal">
              Again
            </span>
          </SplitText>
        </div>

        {/* Rail: same cards and sizing as Popular Picks. Centred when it fits,
            scrolls sideways when it doesn't (auto margins on the ends). */}
        <div className="flex items-center justify-end gap-3 mb-2 sm:mb-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-stone-700 hover:text-[#1E4D38] group transition-colors mr-2"
          >
            <span>Your orders</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
          {items.length > 3 && (
            <>
            <button
              type="button"
              aria-label="Previous items"
              onClick={() => scrollBy(-1)}
              className="hidden sm:flex w-10 h-10 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-700 hover:bg-[#1E4D38] hover:border-[#1E4D38] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next items"
              onClick={() => scrollBy(1)}
              className="hidden sm:flex w-10 h-10 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-700 hover:bg-[#1E4D38] hover:border-[#1E4D38] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            </>
          )}
        </div>
        <ul
          ref={listRef}
          className="flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pt-2 pb-4 [&>li:first-child]:ml-auto [&>li:last-child]:mr-auto"
        >
          {items.map(({ row, product }) => (
            <li
              key={product.productId}
              className="snap-start shrink-0 w-[68%] sm:w-[calc((100%-2*1.25rem)/3)] lg:w-[calc((100%-3*1.25rem)/4)] xl:w-[calc((100%-4*1.25rem)/5)]"
            >
              <ProductCard
                product={product}
                onAddToCart={onAddToCart}
                onToggleFavorite={onToggleFavorite}
                badge={
                  row.timesOrdered > 1
                    ? `Ordered ${row.timesOrdered}×`
                    : `Last ordered ${formatDay(row.lastOrderedAt)}`
                }
                badgeIcon={RotateCcw}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
