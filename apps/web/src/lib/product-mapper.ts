import { Category, Product } from "@/types/store";

/** Shown only when a product or category in the DB has no image_url. */
export const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80";

/** Row shape returned by GET /api/products and GET /api/products/:id. */
export interface ApiProduct {
  productId: number;
  productName: string;
  description: string | null;
  price: string | number;
  expiryDate: string | null;
  imageUrl: string | null;
  isActive: boolean;
  categoryId: number;
  supplierId?: number;
  createdAt?: string;
  categoryName: string | null;
  supplierName?: string | null;
  currentStock: number | null;
  reorderLevel?: number | null;
}

/** Row shape returned by GET /api/categories. */
export interface ApiCategory {
  categoryId: number;
  categoryName: string;
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function mapProduct(p: ApiProduct): Product {
  return {
    productId: p.productId,
    productName: p.productName,
    description: p.description ?? "",
    price: Number(p.price),
    imageUrl: p.imageUrl || PLACEHOLDER_IMAGE,
    images: p.imageUrl ? [p.imageUrl] : undefined,
    categoryId: p.categoryId,
    categoryName: p.categoryName ?? undefined,
    currentStock: p.currentStock == null ? 0 : Number(p.currentStock),
    isActive: p.isActive !== false,
    supplier: p.supplierName ?? undefined,
    expiryDate: p.expiryDate ? String(p.expiryDate) : undefined,
  };
}

export function mapCategory(c: ApiCategory, products: Product[] = []): Category {
  const firstWithImage = products.find(
    (p) => p.categoryId === c.categoryId && p.imageUrl !== PLACEHOLDER_IMAGE
  );
  const count = products.filter((p) => p.categoryId === c.categoryId).length;
  return {
    categoryId: c.categoryId,
    categoryName: c.categoryName,
    slug: slugify(c.categoryName),
    imageUrl: firstWithImage?.imageUrl || PLACEHOLDER_IMAGE,
    itemCount: products.length > 0 ? count : undefined,
  };
}
