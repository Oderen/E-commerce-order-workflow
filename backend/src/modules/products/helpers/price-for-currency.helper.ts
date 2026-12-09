import type { Product } from "../../../database/entities/product.entity.js";
import { OrderCurrency } from "../../../common/types/enums.js";

export function priceForCurrency(product: Product, currency: OrderCurrency): number | null {
  if (currency === OrderCurrency.GBP) {
    return product.priceList.gbpMinor;
  }

  if (currency === OrderCurrency.EUR) {
    return product.priceList.eurMinor;
  }

  return null;
}
