export enum DeliveryCountry {
  GB = "GB",
  IE = "IE",
  FR = "FR",
}

export enum OrderCurrency {
  GBP = "GBP",
  EUR = "EUR",
}

export enum ProductCategory {
  FURNITURE = "furniture",
  ELECTRONICS = "electronics",
}

export enum OrderStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  CANCELLED = "cancelled",
  EXPIRED = "expired",
}

export enum PaymentStatus {
  PENDING = "pending",
  PAID = "paid",
  FAILED = "failed",
  EXPIRED = "expired",
  REFUNDED = "refunded",
}

export enum PaymentOutcome {
  SUCCESS = "success",
  FAILURE = "failure",
}

export enum EmailNotificationType {
  ORDER_CONFIRMATION = "order_confirmation",
  ORDER_REFUND = "order_refund",
}

export enum EmailNotificationStatus {
  PENDING = "pending",
  SENT = "sent",
  FAILED = "failed",
}
