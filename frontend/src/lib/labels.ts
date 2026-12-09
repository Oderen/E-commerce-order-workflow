export const orderStatusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  expired: "Expired",
};

export const paymentStatusLabels: Record<string, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  expired: "Expired",
  refunded: "Refunded",
};

export const productCategoryLabels: Record<string, string> = {
  furniture: "Furniture",
  electronics: "Electronics",
};

export const unpurchasableReasonLabels: Record<string, string> = {
  no_price_in_currency: "Not available in your currency",
  out_of_stock: "Out of stock",
};
