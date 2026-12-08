"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Category, Product } from "@/types/store";
import { ApiCategory, ApiProduct, mapCategory, mapProduct } from "@/lib/product-mapper";

export { PLACEHOLDER_IMAGE, mapProduct, mapCategory, slugify } from "@/lib/product-mapper";
export type { ApiProduct, ApiCategory } from "@/lib/product-mapper";

export async function fetchProducts(params: Record<string, string> = {}): Promise<Product[]> {
  const qs = new URLSearchParams(params).toString();
  const rows = await fetchApi<ApiProduct[]>(`/api/products${qs ? `?${qs}` : ""}`);
  return rows.map(mapProduct);
}

export async function fetchProduct(id: string | number): Promise<Product> {
  return mapProduct(await fetchApi<ApiProduct>(`/api/products/${id}`));
}

export interface BestSeller {
  productId: number;
  unitsSold: number;
  orderCount: number;
}

/** Products ranked by how many orders included them (best first). */
export async function fetchBestSellers(limit = 12): Promise<BestSeller[]> {
  return fetchApi<BestSeller[]>(`/api/products/best-sellers?limit=${limit}`);
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  return fetchApi<ApiCategory[]>("/api/categories");
}

interface CatalogState {
  products: Product[];
  categories: Category[];
  loading: boolean;
  error: string | null;
}

/**
 * Loads the live catalog (products + categories) from the database.
 * `activeOnly` hides products marked inactive (storefront); admins pass false.
 */
export function useCatalog({ activeOnly = true }: { activeOnly?: boolean } = {}): CatalogState {
  const [state, setState] = useState<CatalogState>({
    products: [],
    categories: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    Promise.all([fetchProducts(activeOnly ? { isActive: "true" } : {}), fetchCategories()])
      .then(([products, cats]) => {
        if (!active) return;
        setState({
          products,
          categories: cats.map((c) => mapCategory(c, products)),
          loading: false,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState({
          products: [],
          categories: [],
          loading: false,
          error: err instanceof Error ? err.message : "Failed to load catalog",
        });
      });
    return () => {
      active = false;
    };
  }, [activeOnly]);

  return state;
}
