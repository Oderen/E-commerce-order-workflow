import {
  listProducts,
  type ListProductsParams,
  type ListProductsResponse,
} from "../api/products.js";
import { useAsyncResource } from "./use-async-resource.js";

export function useProducts(params: ListProductsParams) {
  return useAsyncResource<ListProductsResponse>(
    (signal) => listProducts(params, signal),
    [params.email, params.category, params.limit, params.offset],
  );
}
