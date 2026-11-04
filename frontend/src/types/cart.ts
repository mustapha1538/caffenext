export interface CartLine {
  productId: string;
  variantId: string | null;
  quantity: number;
}
export interface QuotedCartLine extends CartLine {
  name: string;
  slug: string | null;
  variantName: string | null;
  image: { url: string; alt: string } | null;
  unitPriceCentimes: number;
  stockQuantity: number;
  lineTotalCentimes: number;
  issue: string | null;
}
export interface CartQuote {
  items: QuotedCartLine[];
  subtotalCentimes: number;
  currency: "MAD";
  hasIssues: boolean;
}
