export interface User {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
}
export interface Product {
  id: string;
  name: string;
  slug: string;
  brand?: string;
  shortDescription?: string;
  kind: string;
  currency: "MAD";
  displayPriceCentimes: number;
  availableStock: number;
  hasVariants: boolean;
  images: { url: string; alt: string }[];
}
export interface CatalogResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
}
export interface ProductDetails extends Product {
  description: string;
  sku: string;
  priceCentimes: number;
  discountPriceCentimes: number | null;
  stockQuantity: number;
  category: { id: string; name: string; slug: string };
  compatibility: string[];
  weightGrams?: number;
  packQuantity?: number;
  roast?: string;
  origin?: string;
  isDecaf?: boolean;
  specifications: { name: string; value: string }[];
  technicalDetails: { name: string; value: string }[];
  variants: {
    id: string;
    code: string;
    name: string;
    priceCentimes: number;
    discountPriceCentimes: number | null;
    stockQuantity: number;
    attributes: { name: string; value: string }[];
  }[];
}
