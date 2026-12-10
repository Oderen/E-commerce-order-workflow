import type { OrderQuoteDto } from "./order-quote-dto.type.js";

export interface OrderDto extends OrderQuoteDto {
  id: string;
  status: string;
  paymentStatus: string;
  paymentExpiresAt: Date;
  refundedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
