"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/store/Navbar";
import { HeroSection } from "@/components/store/HeroSection";
import { CategorySection } from "@/components/store/CategorySection";
import { CatalogError } from "@/components/store/CatalogError";
import { FeaturedProducts } from "@/components/store/FeaturedProducts";
import { BuyAgain } from "@/components/store/BuyAgain";
import { FreshPromiseBento } from "@/components/store/FreshPromiseBento";
import { CinematicFooter } from "@/components/ui/motion-footer";
import { Product, Category } from "@/types/store";
import { useCart } from "@/context/CartContext";
import { useCatalog } from "@/lib/catalog";

export default function HomePage() {
  const { addToCart, showToast } = useCart();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { products, categories, loading, error, retry } = useCatalog();

  // Featured pool = in-stock products; FeaturedProducts picks a varied rail from it
  const featuredProducts = useMemo(() => {
    const inStock = products.filter((p) => (p.currentStock ?? 0) > 0);
    return inStock.length > 0 ? inStock : products;
  }, [products]);

  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
  };

  const handleSelectCategory = (category: Category) => {
    router.push(`/products?category=${encodeURIComponent(category.categoryName)}`);
  };

  const handleSearch = (query: string) => {
    if (query.trim()) {
      showToast(`Searching for "${query}"`);
    }
  };

  // Filter products if a category is selected
  const displayedProducts = selectedCategory
    ? featuredProducts.filter(
        (p) => p.categoryName === selectedCategory || selectedCategory === "All"
      )
    : featuredProducts;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      
      {/* A. Top Navigation */}
      <Navbar />

      {/* Main Content Sections - Hero starts right at top under transparent navbar */}
      <main className="flex-1">
        {/* B. Hero Section */}
        <HeroSection
          products={products}
          categories={categories}
          loading={loading && !error}
          unavailable={!!error}
          onAddToCart={handleAddToCart}
        />


        {/* Everything after the hero rides up over it like a curtain */}
        <div className="hero-curtain-cover">
        {error ? (
          <CatalogError onRetry={retry} retrying={loading} />
        ) : (
        <>
        {/* D. Shop by Category */}
        <CategorySection
          categories={categories}
          onSelectCategory={handleSelectCategory}
        />

        {/* Buy again (signed-in shoppers with past orders only) */}
        <BuyAgain products={products} onAddToCart={handleAddToCart} />

        {/* E. Featured Products */}
        <FeaturedProducts
          products={displayedProducts}
          loading={loading}
          onAddToCart={handleAddToCart}
          onViewAllClick={() => {
            setSelectedCategory(null);
            showToast("Showing all popular picks");
          }}
        />
        </>
        )}

        {/* F. Why SmartMart: promo + promises as a bento grid */}
        <FreshPromiseBento products={products} loading={loading} unavailable={!!error} />
        </div>
      </main>

      {/* H. Cinematic curtain-reveal footer (Only on Homepage) */}
      <CinematicFooter />

    </div>
  );
}