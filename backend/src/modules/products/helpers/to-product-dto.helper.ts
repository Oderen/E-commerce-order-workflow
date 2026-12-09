import type { Customer } from "../../../database/entities/customer.entity.js";
import type { Product } from "../../../database/entities/product.entity.js";
import { priceForCurrency } from "./price-for-currency.helper.js";
import type { ProductDto } from "../types/product-dto.type.js";
import { OrderCurrency } from "../../../common/types/enums.js";

export const DEFAULT_PRICING_CURRENCY = OrderCurrency.GBP;

export function formatToProductDto(product: Product, customer: Customer | null): ProductDto {
  const base = {
    id: product.id,
    name: product.name,
    shortDescription: product.shortDescription,
    category: product.category,
    inStock: Math.max(0, product.inStock),
    allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
    priceList: {
      gbpMinor: product.priceList.gbpMinor,
      eurMinor: product.priceList.eurMinor,
    },
  };

  // Guest pricing is an indicative GBP figure; the authoritative currency/price is resolved at
  // /orders/quote time from the customer's real currency.
  const currency = customer?.orderCurrency ?? DEFAULT_PRICING_CURRENCY;
  const unitPriceNetMinor = priceForCurrency(product, currency);
  const outOfStock = product.inStock <= 0 && !product.allowSellingWhenOutOfStock;

  let unpurchasableReason: ProductDto["unpurchasableReason"] = null;
  if (unitPriceNetMinor === null) {
    unpurchasableReason = "no_price_in_currency";
  } else if (outOfStock) {
    unpurchasableReason = "out_of_stock";
  }

  return {
    ...base,
    pricing: { currency, unitPriceNetMinor },
    purchasable: unpurchasableReason === null,
    unpurchasableReason,
  };
}
