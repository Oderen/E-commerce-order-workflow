import type { ProductCategory } from "../../../common/types/enums.js";

export interface ListProductsInput {
  email?: string;
  category?: ProductCategory;
  limit: number;
  offset: number;
}
