"use client";

import { useCallback, useEffect, useState } from "react";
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
  /** Load again after a failure. `error` stays set until the new attempt succeeds. */
  retry: () => void;
}

type CatalogData = { products: Product[]; categories: Category[] };

/**
 * One copy of the catalog per tab, shared by every page. The first page that
 * needs it downloads it; later pages render from this copy at once and refresh
 * it quietly in the background, so stock and prices stay current.
 * Keyed by `activeOnly` (storefront vs admin view).
 */
const cache = new Map<boolean, CatalogData>();
const inflight = new Map<boolean, Promise<CatalogData>>();

function loadCatalog(activeOnly: boolean): Promise<CatalogData> {
  const pending = inflight.get(activeOnly);
  if (pending) return pending; // pages mounting together share one request

  const request = Promise.all([fetchProducts(activeOnly ? { isActive: "true" } : {}), fetchCategories()])
    .then(([products, cats]) => {
      const data = { products, categories: cats.map((c) => mapCategory(c, products)) };
      cache.set(activeOnly, data);
      return data;
    })
    .finally(() => inflight.delete(activeOnly));
  inflight.set(activeOnly, request);
  return request;
}

/** Download the storefront catalog ahead of time (e.g. on hover), so the next page has it ready. */
export function prefetchCatalog(activeOnly = true) {
  if (!cache.has(activeOnly)) loadCatalog(activeOnly).catch(() => undefined);
}

/** Drop the saved copy, e.g. after an admin edits products; the next page downloads it fresh. */
export function invalidateCatalog() {
  cache.clear();
}

/**
 * The live catalog (products + categories) from the database.
 * `activeOnly` hides products marked inactive (storefront); admins pass false.
 * Served from the shared copy when there is one, then refreshed in the background.
 */
export function useCatalog({ activeOnly = true }: { activeOnly?: boolean } = {}): CatalogState {
  const [state, setState] = useState<Omit<CatalogState, "retry">>(() => {
    const cached = cache.get(activeOnly);
    return cached
      ? { ...cached, loading: false, error: null }
      : { products: [], categories: [], loading: true, error: null };
  });

  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true }));
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    loadCatalog(activeOnly)
      .then((data) => {
        if (active) setState({ ...data, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!active) return;
        // a failed background refresh keeps showing the saved copy
        if (cache.has(activeOnly)) return;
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
  }, [activeOnly, attempt]);

  return { ...state, retry };
}
