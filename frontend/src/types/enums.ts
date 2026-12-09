export const OrderStatus = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
  EXPIRED: "expired",
} as const;

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const PaymentStatus = {
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  EXPIRED: "expired",
  REFUNDED: "refunded",
} as const;

export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentOutcome = {
  SUCCESS: "success",
  FAILURE: "failure",
} as const;

export type PaymentOutcome = (typeof PaymentOutcome)[keyof typeof PaymentOutcome];

export const ProductCategory = {
  FURNITURE: "furniture",
  ELECTRONICS: "electronics",
} as const;

export type ProductCategory = (typeof ProductCategory)[keyof typeof ProductCategory];

export const OrderCurrency = {
  GBP: "GBP",
  EUR: "EUR",
} as const;

export type OrderCurrency = (typeof OrderCurrency)[keyof typeof OrderCurrency];

export const DeliveryCountry = {
  GB: "GB",
  IE: "IE",
  FR: "FR",
  DE: "DE",
  US: "US",
} as const;

export type DeliveryCountry = (typeof DeliveryCountry)[keyof typeof DeliveryCountry];
