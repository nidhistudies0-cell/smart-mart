export interface Category {
  categoryId: number;
  categoryName: string;
  slug: string;
  imageUrl: string;
  itemCount?: number;
}

export interface NutritionalInfo {
  servingSize?: string;
  calories?: string;
  protein?: string;
  carbs?: string;
  fat?: string;
  fiber?: string;
}

export interface Product {
  productId: number;
  productName: string;
  description?: string | null;
  fullDescription?: string;
  price: number;
  packageSize?: string;
  imageUrl: string;
  images?: string[];
  categoryId: number;
  categoryName?: string;
  currentStock?: number;
  isActive: boolean;
  isPopular?: boolean;
  unitPrice?: string;
  supplier?: string;
  expiryDate?: string;
  highlights?: string[];
  storageInstructions?: string;
  nutritionalInfo?: NutritionalInfo;
}

export interface BenefitItem {
  id: string;
  title: string;
  description: string;
  icon: "range" | "fresh" | "inventory" | "delivery";
  accentColor: "mint" | "peach";
}

export interface HeroStat {
  label: string;
  value: string;
}

export type SortOption =
  | "relevance"
  | "price-low-high"
  | "price-high-low"
  | "name-asc"
  | "newest";

export type ViewMode = "grid" | "list";

export interface FilterState {
  category: string;
  maxPrice: number;
  availability: "all" | "in-stock" | "out-of-stock";
  sortBy: SortOption;
  searchQuery: string;
}
