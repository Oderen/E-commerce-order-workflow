import type { Product } from "../../../database/entities/product.entity.js";
import { OrderCurrency } from "../../../common/types/enums.js";

export interface ProductDto {
  id: string;
  name: string;
  shortDescription: string;
  category: Product["category"];
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  priceList: { gbpMinor: number | null; eurMinor: number | null };
  pricing?: { currency: OrderCurrency; unitPriceNetMinor: number | null };
  purchasable?: boolean;
  unpurchasableReason?: "no_price_in_currency" | "out_of_stock" | null;
}
