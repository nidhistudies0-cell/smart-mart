"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Navbar } from "@/components/store/Navbar";
import { CinematicFooter } from "@/components/ui/motion-footer";
import { ProductToolbar } from "@/components/store/ProductToolbar";
import { ProductFilters } from "@/components/store/ProductFilters";
import { ProductGrid } from "@/components/store/ProductGrid";
import { Pagination } from "@/components/store/Pagination";
import { Product, SortOption, ViewMode } from "@/types/store";
import { X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useCatalog } from "@/lib/catalog";

const ITEMS_PER_PAGE = 20;

export function ProductsPageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // URL Query Sync
  const categoryParam = searchParams.get("category") || "all";
  const searchParam = searchParams.get("search") || "";
  const sortParam = (searchParams.get("sort") as SortOption) || "relevance";

  // State
  const [selectedCategory, setSelectedCategory] = useState<string>(categoryParam);
  const [searchQuery, setSearchQuery] = useState<string>(searchParam);
  const [maxPriceFilter, setMaxPrice] = useState<number | null>(null);
  const [availability, setAvailability] = useState<"all" | "in-stock" | "out-of-stock">("all");
  const [sortBy, setSortBy] = useState<SortOption>(sortParam);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { products, categories: categoriesList, loading, error } = useCatalog();
  const priceCeiling = useMemo(
    () => Math.max(10, Math.ceil(Math.max(0, ...products.map((p) => p.price)) / 10) * 10),
    [products]
  );
  const maxPrice = maxPriceFilter ?? priceCeiling;

  // Cart from Global Context
  const { addToCart, showToast } = useCart();

  // Keep in sync if URL params change
  useEffect(() => {
    if (categoryParam) setSelectedCategory(categoryParam);
  }, [categoryParam]);

  useEffect(() => {
    if (searchParam) setSearchQuery(searchParam);
  }, [searchParam]);

  // Filtering can shrink the page a lot; if the user is scrolled down they'd
  // land on the footer. Bring the top of the results back into view instead.
  const resultsRef = useRef<HTMLDivElement>(null);
  const filtersMounted = useRef(false);
  useEffect(() => {
    if (!filtersMounted.current) {
      filtersMounted.current = true;
      return;
    }
    const el = resultsRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedCategory, searchQuery, maxPriceFilter, availability, sortBy]);

  // Handle Category selection
  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
  };

  // Handle Search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  // Filter & Sort Logic
  const filteredAndSortedProducts = useMemo(() => {
    let list = [...products];

    // 1. Category Filter
    if (selectedCategory && selectedCategory !== "all") {
      list = list.filter(
        (p) =>
          p.categoryName?.toLowerCase() === selectedCategory.toLowerCase() ||
          p.categoryName?.toLowerCase().includes(selectedCategory.toLowerCase())
      );
    }

    // 2. Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.productName.toLowerCase().includes(q) ||
          p.categoryName?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    // 3. Price Filter
    list = list.filter((p) => p.price <= maxPrice);

    // 4. Availability Filter
    if (availability === "in-stock") {
      list = list.filter((p) => (p.currentStock ?? 0) > 0);
    } else if (availability === "out-of-stock") {
      list = list.filter((p) => (p.currentStock ?? 0) === 0);
    }

    // 5. Sorting
    list.sort((a, b) => {
      switch (sortBy) {
        case "price-low-high":
          return a.price - b.price;
        case "price-high-low":
          return b.price - a.price;
        case "name-asc":
          return a.productName.localeCompare(b.productName);
        case "newest":
          return b.productId - a.productId;
        case "relevance":
        default:
          return 0;
      }
    });

    return list;
  }, [products, selectedCategory, searchQuery, maxPrice, availability, sortBy]);

  // Pagination calculation
  const totalItems = filteredAndSortedProducts.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

  const displayedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAndSortedProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAndSortedProducts, currentPage]);

  // Reset Filters
  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setMaxPrice(null);
    setAvailability("all");
    setSortBy("relevance");
    setCurrentPage(1);
    showToast("All filters have been reset");
  };

  // Add to Cart handler
  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
  };

  // Active filter count
  const activeFilterCount =
    (selectedCategory !== "all" ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0) +
    (maxPriceFilter !== null && maxPriceFilter < priceCeiling ? 1 : 0) +
    (availability !== "all" ? 1 : 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      
      {/* 1. Navbar */}
      <Navbar
        searchQuery={searchQuery}
        onSearch={handleSearch}
      />

      {/* 2. Main Shop Content */}
      <main className="flex-1 w-full max-w-[1536px] mx-auto px-4 sm:px-8 lg:px-14 pt-8 sm:pt-12 pb-20 sm:pb-28">
        
        {/* Page Toolbar (Heading, Product count, Sort, Grid/List toggle) */}
        <ProductToolbar
          totalCount={totalItems}
          sortBy={sortBy}
          onSortByChange={(opt) => {
            setSortBy(opt);
            setCurrentPage(1);
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onOpenMobileFilters={() => setMobileFiltersOpen(true)}
          activeFilterCount={activeFilterCount}
        />

        {/* Two-Column Layout: Filters on Left (260px) + Product Grid on Right */}
        <div ref={resultsRef} className="grid grid-cols-1 lg:grid-cols-[272px_minmax(0,1fr)] gap-8 xl:gap-10 items-start scroll-mt-28">
          
          {/* Desktop Left Filter Panel (Cols 3 / 12) */}
          <div className="hidden lg:block sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto no-scrollbar rounded-[2rem]">
            <ProductFilters
              selectedCategory={selectedCategory}
              onSelectCategory={handleSelectCategory}
              maxPrice={maxPrice}
              onMaxPriceChange={(val) => {
                setMaxPrice(val);
                setCurrentPage(1);
              }}
              availability={availability}
              onAvailabilityChange={(val) => {
                setAvailability(val);
                setCurrentPage(1);
              }}
              sortBy={sortBy}
              onSortByChange={(val) => {
                setSortBy(val);
                setCurrentPage(1);
              }}
              onResetFilters={activeFilterCount > 0 ? handleResetFilters : undefined}
              categoriesList={categoriesList}
              priceCeiling={priceCeiling}
            />
          </div>

          {/* Right Product Grid Area (Cols 9 / 12) */}
          <div className="w-full min-w-0">
            {loading && (
              <p className="text-center text-sm text-stone-500 py-12">Loading products...</p>
            )}
            {error && (
              <p className="text-center text-sm text-red-600 py-12">Could not load products: {error}</p>
            )}
            {!loading && !error && (
            <ProductGrid
              products={displayedProducts}
              viewMode={viewMode}
              onAddToCart={handleAddToCart}
              onResetFilters={handleResetFilters}
            />
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => {
                  setCurrentPage(page);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            )}
          </div>

        </div>

      </main>

      <CinematicFooter />

      {/* Mobile Filter Drawer / Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-[#173D2C] text-[#FAF7F2] h-full shadow-2xl overflow-y-auto z-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-end px-5 pt-4">
                <button
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="p-1.5 rounded-full text-[#A9C2B1] hover:bg-white/10 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ProductFilters
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectCategory}
                maxPrice={maxPrice}
                onMaxPriceChange={setMaxPrice}
                availability={availability}
                onAvailabilityChange={setAvailability}
                sortBy={sortBy}
                onSortByChange={setSortBy}
                onResetFilters={handleResetFilters}
                categoriesList={categoriesList}
              priceCeiling={priceCeiling}
              />
            </div>

            <div className="p-5 border-t border-white/10">
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full py-3 rounded-full bg-[#FAF7F2] text-[#173D2C] font-bold text-sm hover:bg-white transition-colors"
              >
                Apply Filters ({totalItems})
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
