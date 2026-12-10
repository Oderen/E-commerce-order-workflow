import type { OrderQuoteDto } from "./order-quote-dto.type.js";

export interface OrderDto extends OrderQuoteDto {
  id: string;
  status: string;
  paymentStatus: string;
  paymentExpiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
