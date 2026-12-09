export interface OrderSummaryDto {
  id: string;
  status: string;
  paymentStatus: string;
  currency: string;
  totalPayableMinor: number;
  itemCount: number;
  createdAt: Date;
}
