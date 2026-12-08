"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Category } from "@/types/store";
import SplitText from "@/components/ui/SplitText";
import CircularCarousel from "@/components/ui/CircularCarousel";

interface CategorySectionProps {
  categories?: Category[];
  onSelectCategory?: (category: Category) => void;
}

const categoryHref = (category: Category) =>
  `/products?category=${encodeURIComponent(category.categoryName)}`;

export function CategorySection({ categories = [], onSelectCategory }: CategorySectionProps) {
  const [active, setActive] = useState(0);

  const items = useMemo(
    () =>
      categories.map((c) => ({
        src: c.imageUrl,
        alt: c.categoryName,
        title: c.categoryName,
        subtitle:
          c.itemCount !== undefined
            ? `${c.itemCount} ${c.itemCount === 1 ? "product" : "products"}`
            : "",
      })),
    [categories]
  );

  const current = categories[active] ?? categories[0];

  // Clicking the front card (or pressing Enter) opens it; clicking any other card turns it to the front.
  const handleItemClick = (_item: unknown, index: number) => {
    if (index !== active) return;
    const category = categories[index];
    if (category) onSelectCategory?.(category);
  };

  return (
    <section id="categories" className="pt-12 pb-4 sm:pt-16 sm:pb-6 lg:pt-28 overflow-hidden scroll-mt-20">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-4 sm:mb-6 max-w-3xl mx-auto px-4">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            Shop by Category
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
            <span>Explore Our</span>{" "}
            <span className="text-[#215E3F] inline-block font-serif italic font-medium tracking-normal">Categories</span>
          </SplitText>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="h-[340px] sm:h-[520px] flex items-center justify-center" aria-hidden="true">
          <div className="h-56 w-48 rounded-3xl bg-stone-200/70 animate-pulse" />
        </div>
      ) : (
        <>
          <div className="relative w-full h-[340px] sm:h-[520px] text-stone-900">
            <CircularCarousel
              items={items}
              preset="cylinder"
              intro="rise"
              cardWidth={230}
              aspectRatio={0.8}
              gap={22}
              speed={12}
              cornerRadius={22}
              fadeColor="#FAF7F2"
              depthFade={0.7}
              captions
              onChange={setActive}
              onItemClick={handleItemClick}
            />
          </div>

          <div className="mt-2 flex flex-col items-center gap-3 px-4">
            {current && (
              <Link
                href={categoryHref(current)}
                className="inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#163C2B] group"
              >
                Shop {current.categoryName}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
            <p className="text-sm text-stone-600">Drag to spin, or click a category to bring it forward</p>
          </div>
        </>
      )}
    </section>
  );
}
