import type { Customer } from "../../../database/entities/customer.entity.js";
import type { Product } from "../../../database/entities/product.entity.js";
import { priceForCurrency } from "./price-for-currency.helper.js";
import type { ProductDto } from "../types/product-dto.type.js";

export function formatToProductDto(product: Product, customer: Customer | null): ProductDto {
  const base: ProductDto = {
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

  if (!customer) {
    return base;
  }

  const unitPriceNetMinor = priceForCurrency(product, customer.orderCurrency);
  const outOfStock = product.inStock <= 0 && !product.allowSellingWhenOutOfStock;

  let unpurchasableReason: ProductDto["unpurchasableReason"] = null;
  if (unitPriceNetMinor === null) {
    unpurchasableReason = "no_price_in_currency";
  } else if (outOfStock) {
    unpurchasableReason = "out_of_stock";
  }

  return {
    ...base,
    pricing: { currency: customer.orderCurrency, unitPriceNetMinor },
    purchasable: unpurchasableReason === null,
    unpurchasableReason,
  };
}
