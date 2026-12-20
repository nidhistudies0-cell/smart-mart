"use client";

import React, { useState } from "react";
import { LayoutGrid, List, ChevronDown, Filter } from "lucide-react";
import { SortOption, ViewMode } from "@/types/store";

interface ProductToolbarProps {
  totalCount: number;
  sortBy: SortOption;
  onSortByChange: (val: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (val: ViewMode) => void;
  onOpenMobileFilters?: () => void;
  activeFilterCount?: number;
  /** Show only the count beside the controls, for pages that have their own heading (admin). */
  compact?: boolean;
}

export function ProductToolbar({
  totalCount,
  sortBy,
  onSortByChange,
  viewMode,
  onViewModeChange,
  onOpenMobileFilters,
  activeFilterCount = 0,
  compact = false,
}: ProductToolbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const sortLabels: Record<SortOption, string> = {
    relevance: "Relevance",
    "price-low-high": "Price: Low to High",
    "price-high-low": "Price: High to Low",
    "name-asc": "Name (A - Z)",
    newest: "Newest First",
  };

  const sortOptions: SortOption[] = [
    "relevance",
    "price-low-high",
    "price-high-low",
    "name-asc",
    "newest",
  ];

  return (
    <div
      className={`flex justify-between ${
        compact ? "flex-wrap items-center gap-3" : "flex-col md:flex-row md:items-end gap-5 mb-8 sm:mb-10"
      }`}
    >
      {/* Left: Eyebrow and Heading */}
      {compact ? (
        <p className="text-sm font-semibold text-stone-600">
          {totalCount} {totalCount === 1 ? "product" : "products"}
        </p>
      ) : (
        <div>
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-2 sm:mb-3">
            The shop
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
            All <span className="text-[#215E3F] font-serif italic font-medium tracking-normal">Products</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base text-stone-500">
            {totalCount} {totalCount === 1 ? "product" : "products"} picked fresh for you.
          </p>
        </div>
      )}

      {/* Right Controls: Count, Sort Dropdown, View Toggle, Mobile Filter Button */}
      <div className="flex items-center flex-wrap sm:flex-nowrap gap-2 sm:gap-3 self-start md:self-end">
        
        {/* Mobile Filter Button */}
        {onOpenMobileFilters && (
          <button
            onClick={onOpenMobileFilters}
            className="lg:hidden flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-full bg-[#1E4D38] text-white hover:bg-[#163C2B] transition-colors"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#FAF7F2] text-[#1E4D38] text-[10px] flex items-center justify-center font-bold ml-1">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}

        {/* Sort by Dropdown */}
        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm text-stone-500 font-medium hidden md:inline">
              Sort by
            </span>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F3EEE5] border border-stone-200/70 text-xs sm:text-sm font-semibold text-stone-800 hover:border-stone-300 transition-colors cursor-pointer"
            >
              <span>{sortLabels[sortBy]}</span>
              <ChevronDown className="w-4 h-4 text-stone-500" />
            </button>
          </div>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setDropdownOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-[#FAF7F2] border border-stone-200/80 shadow-[0_18px_40px_-18px_rgba(60,45,25,0.35)] p-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
                {sortOptions.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => {
                      onSortByChange(opt);
                      setDropdownOpen(false);
                    }}
                    className={`w-full px-3.5 py-2 rounded-xl text-left text-xs sm:text-sm transition-colors flex items-center justify-between cursor-pointer ${
                      sortBy === opt
                        ? "bg-[#1E4D38] text-white font-semibold"
                        : "text-stone-700 hover:bg-[#F3EEE5]"
                    }`}
                  >
                    <span>{sortLabels[opt]}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Grid / List View Toggle */}
        <div className="flex items-center gap-1 bg-[#F3EEE5] p-1 rounded-full border border-stone-200/70">
          <button
            onClick={() => onViewModeChange("grid")}
            aria-label="Grid view"
            className={`p-2 rounded-full transition-all cursor-pointer ${
              viewMode === "grid"
                ? "bg-[#1E4D38] text-white shadow-2xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => onViewModeChange("list")}
            aria-label="List view"
            className={`p-2 rounded-full transition-all cursor-pointer ${
              viewMode === "list"
                ? "bg-[#1E4D38] text-white shadow-2xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}
