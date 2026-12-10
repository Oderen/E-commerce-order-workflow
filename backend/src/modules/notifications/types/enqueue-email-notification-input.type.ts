import type { Order } from "../../../database/entities/order.entity.js";
import type { OrderDto } from "../../orders/types/order-dto.type.js";

export interface EnqueueEmailNotificationInput {
  order: Order;
  recipientEmail: string;
  payload: OrderDto;
}
