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
