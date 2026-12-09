export function resolveUnitPriceMinor(
  priceList: { gbpMinor: number | null; eurMinor: number | null },
  currency: string,
): number | null {
  if (currency === "GBP") return priceList.gbpMinor;
  if (currency === "EUR") return priceList.eurMinor;
  return null;
}

// Matches the backend's DEFAULT_PRICING_CURRENCY (see products/helpers/to-product-dto.helper.ts).
export const DISPLAY_CURRENCY_FALLBACK = "GBP";
