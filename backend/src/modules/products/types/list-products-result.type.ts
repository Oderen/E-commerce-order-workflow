import type { ProductDto } from "./product-dto.type.js";

export interface ListProductsResult {
  products: ProductDto[];
  total: number;
  limit: number;
  offset: number;
  customer: { email: string; currency: string; deliveryCountry: string } | null;
}
