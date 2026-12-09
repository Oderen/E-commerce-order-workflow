import { request } from "./client.js";
import type { ListMeta, ProductDto } from "../types/api.js";

export interface ListProductsParams {
  email?: string;
  category?: string;
  limit?: number;
  offset?: number;
}

export interface ListProductsResponse {
  data: ProductDto[];
  meta: ListMeta & {
    customer: { email: string; currency: string; deliveryCountry: string } | null;
  };
}

export function listProducts(
  params: ListProductsParams,
  signal?: AbortSignal,
): Promise<ListProductsResponse> {
  return request<ListProductsResponse>("/products", { query: { ...params }, signal });
}
