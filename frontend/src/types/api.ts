export interface ProductDto {
  id: string;
  name: string;
  shortDescription: string;
  category: string | null;
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  priceList: { gbpMinor: number | null; eurMinor: number | null };
  pricing: { currency: string; unitPriceNetMinor: number | null };
  purchasable: boolean;
  unpurchasableReason: "no_price_in_currency" | "out_of_stock" | null;
}

export interface OrderItemDto {
  productId: string;
  productName: string;
  productCategory: string | null;
  quantity: number;
  unitPriceNetMinor: number;
  lineNetMinor: number;
  lineDiscountMinor: number;
  lineTaxableNetMinor: number;
  lineVatMinor: number;
  lineTotalMinor: number;
  discountApplied: boolean;
}

export interface OrderQuoteDto {
  customer: { email: string; deliveryCountry: string };
  currency: string;
  vatRateBps: number;
  items: OrderItemDto[];
  appliedCoupon: { code: string; discountPercentage: number; category: string | null } | null;
  totals: {
    subtotalNetMinor: number;
    discountTotalMinor: number;
    taxableNetMinor: number;
    vatTotalMinor: number;
    totalPayableMinor: number;
  };
}

export interface OrderDto extends OrderQuoteDto {
  id: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderSummaryDto {
  id: string;
  status: string;
  paymentStatus: string;
  currency: string;
  totalPayableMinor: number;
  itemCount: number;
  createdAt: string;
}

export interface ListMeta {
  total: number;
  limit: number;
  offset: number;
}

export interface OrderRequestBody {
  email: string;
  items: { productId: string; quantity: number }[];
  couponCode?: string;
}
