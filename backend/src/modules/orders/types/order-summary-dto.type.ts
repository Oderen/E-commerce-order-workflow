export interface OrderSummaryDto {
  id: string;
  status: string;
  paymentStatus: string;
  paymentExpiresAt: Date;
  currency: string;
  totalPayableMinor: number;
  itemCount: number;
  createdAt: Date;
}
