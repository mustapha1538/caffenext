export interface AdminCategory {
  _id: string;
  name: string;
  slug: string;
  isActive: boolean;
}
export interface AdminImage {
  url: string;
  alt: string;
}
export interface AdminProduct {
  __v: number;
  _id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  shortDescription: string;
  kind: string;
  category: string;
  brand?: string;
  priceCentimes: number;
  discountPriceCentimes?: number | null;
  stockQuantity: number;
  status: "draft" | "active" | "archived";
  images: AdminImage[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  compatibility: string[];
  weightGrams?: number | null;
  packQuantity?: number | null;
  roast?: string | null;
  variants: unknown[];
}
