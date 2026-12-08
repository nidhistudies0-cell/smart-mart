"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import { Product, ViewMode } from "@/types/store";
import { ProductCard } from "./ProductCard";
import { SearchX, RotateCcw } from "lucide-react";
import Masonry from "@/components/ui/Masonry";

/** Height-to-width ratios the masonry tiles cycle through. Keyed by product id so a card keeps its shape across filters. */
const TILE_RATIOS = [1.35, 1.6, 1.45, 1.75, 1.3, 1.55];

const SMALL_SCREEN = "(max-width: 639px)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(SMALL_SCREEN);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useSmallScreen = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(SMALL_SCREEN).matches, () => false);

interface ProductGridProps {
  products: Product[];
  viewMode: ViewMode;
  onAddToCart?: (product: Product) => void;
  onToggleFavorite?: (product: Product, isFav: boolean) => void;
  onResetFilters?: () => void;
}

export function ProductGrid({
  products,
  viewMode,
  onAddToCart,
  onToggleFavorite,
  onResetFilters,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200/80 p-12 text-center shadow-2xs space-y-4 my-6">
        <div className="w-16 h-16 rounded-full bg-[#FAF5EE] text-stone-400 flex items-center justify-center mx-auto">
          <SearchX className="w-8 h-8 stroke-1 text-stone-400" />
        </div>
        <div className="max-w-md mx-auto space-y-1">
          <h3 className="text-lg font-bold text-stone-800">
            No products match your criteria
          </h3>
          <p className="text-sm text-stone-500 font-normal">
            Try adjusting your category, price range, or availability filter to find what you&apos;re looking for.
          </p>
        </div>
        {onResetFilters && (
          <div className="pt-2">
            <button
              onClick={onResetFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#1E4D38] hover:bg-[#163C2B] transition-colors shadow-2xs cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset All Filters</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div className="flex flex-col gap-3 sm:gap-4">
        {products.map((product) => (
          <ProductCard
            key={product.productId}
            product={product}
            viewMode="list"
            onAddToCart={onAddToCart}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    );
  }

  return (
    <MasonryGrid products={products} onAddToCart={onAddToCart} onToggleFavorite={onToggleFavorite} />
  );
}

function MasonryGrid({
  products,
  onAddToCart,
  onToggleFavorite,
}: Pick<ProductGridProps, "products" | "onAddToCart" | "onToggleFavorite">) {
  const small = useSmallScreen();

  const items = useMemo(
    () =>
      products.map((product) => ({
        id: product.productId,
        img: product.imageUrl,
        alt: product.productName,
        width: 100,
        height: Math.round(100 * TILE_RATIOS[product.productId % TILE_RATIOS.length]),
        product,
      })),
    [products]
  );

  return (
    <Masonry
      items={items}
      columnWidth={small ? 150 : 210}
      gap={small ? 12 : 18}
      radius={24}
      animateFrom="bottom"
      stagger={0.04}
      hoverEffect="none"
      captions="none"
      lightbox={false}
      draggable={false}
      renderTile={(item) => (
        <ProductCard
          product={item.product}
          viewMode="grid"
          fill
          onAddToCart={onAddToCart}
          onToggleFavorite={onToggleFavorite}
        />
      )}
    />
  );
}
