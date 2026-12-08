"use client";

import React, { useState } from "react";
import { ChevronDown, Check, RotateCcw } from "lucide-react";
import { SortOption } from "@/types/store";

interface ProductFiltersProps {
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  maxPrice: number;
  onMaxPriceChange: (val: number) => void;
  availability: "all" | "in-stock" | "out-of-stock";
  onAvailabilityChange: (val: "all" | "in-stock" | "out-of-stock") => void;
  sortBy: SortOption;
  onSortByChange: (val: SortOption) => void;
  onResetFilters?: () => void;
  categoriesList?: { categoryId: number; categoryName: string }[];
  priceCeiling?: number;
}

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: "relevance", label: "Relevance" },
  { id: "price-low-high", label: "Price: Low to High" },
  { id: "price-high-low", label: "Price: High to Low" },
  { id: "name-asc", label: "Name (A - Z)" },
  { id: "newest", label: "Newest First" },
];

/** a pill that reads as "on" with a cream fill, like the landing page pills */
const pill = (on: boolean) =>
  `w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-full text-sm text-left transition-colors cursor-pointer ${
    on ? "bg-[#FAF7F2] text-[#173D2C] font-semibold" : "text-[#D7E4DA] hover:bg-white/[0.07] hover:text-white"
  }`;

/** dark forest-green filter panel */
export function ProductFilters({
  selectedCategory,
  onSelectCategory,
  maxPrice,
  onMaxPriceChange,
  availability,
  onAvailabilityChange,
  sortBy,
  onSortByChange,
  onResetFilters,
  categoriesList,
  priceCeiling = 500,
}: ProductFiltersProps) {
  const categories = [
    { id: "all", name: "All categories" },
    ...(categoriesList ?? []).map((c) => ({ id: c.categoryName, name: c.categoryName })),
  ];
  const pricePct = priceCeiling > 0 ? (maxPrice / priceCeiling) * 100 : 100;

  return (
    <aside className="w-full rounded-[2rem] bg-[#173D2C] p-5 text-[#FAF7F2] space-y-1">
      <div className="flex items-center justify-between px-1 pb-2">
        <span className="font-serif text-xl">Filter</span>
        {onResetFilters && (
          <button
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-[#8FD3A8] transition-colors hover:bg-white/[0.07] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      <Section title="Categories">
        <div className="space-y-0.5">
          {categories.map((cat) => {
            const on =
              cat.id === "all" ? selectedCategory === "all" : selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button key={cat.id} onClick={() => onSelectCategory(cat.id === "all" ? "all" : cat.name)} className={pill(on)}>
                <span className="truncate">{cat.name}</span>
                {on && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Price">
        <div className="px-1">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-xs text-[#A9C2B1]">Up to</span>
            <span className="text-lg font-bold text-[#FAF7F2]">₹{maxPrice}</span>
          </div>
          <input
            type="range"
            min="0"
            max={priceCeiling}
            step="10"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange(Number(e.target.value))}
            aria-label="Maximum price"
            className="filter-range w-full cursor-pointer"
            style={{ ["--fill" as string]: `${pricePct}%` }}
          />
          <div className="mt-1.5 flex justify-between text-[11px] text-[#A9C2B1]">
            <span>₹0</span>
            <span>₹{priceCeiling}</span>
          </div>
        </div>
      </Section>

      <Section title="Availability">
        <div className="flex gap-2 px-1">
          {(
            [
              ["all", "All"],
              ["in-stock", "In stock"],
              ["out-of-stock", "Sold out"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => onAvailabilityChange(id)}
              className={`flex-1 rounded-full px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                availability === id
                  ? "bg-[#FAF7F2] text-[#173D2C]"
                  : "border border-white/15 text-[#D7E4DA] hover:border-white/30 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Sort by" last>
        <div className="space-y-0.5">
          {SORT_OPTIONS.map((opt) => (
            <button key={opt.id} onClick={() => onSortByChange(opt.id)} className={pill(sortBy === opt.id)}>
              <span>{opt.label}</span>
              {sortBy === opt.id && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} />}
            </button>
          ))}
        </div>
      </Section>
    </aside>
  );
}

function Section({ title, last, children }: { title: string; last?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={last ? "pt-3" : "border-b border-white/10 py-3"}>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-1 pb-2 text-left cursor-pointer"
      >
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#A9C2B1]">{title}</span>
        <ChevronDown className={`h-4 w-4 text-[#A9C2B1] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && children}
    </div>
  );
}
