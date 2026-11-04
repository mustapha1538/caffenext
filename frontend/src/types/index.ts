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
