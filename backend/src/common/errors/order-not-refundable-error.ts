import type { OrderStatus, PaymentStatus } from "../types/enums.js";
import { CustomError } from "./custom-error.js";

export class OrderNotRefundableError extends CustomError {
  statusCode = 409;

  constructor(orderId: string, status: OrderStatus, paymentStatus: PaymentStatus) {
    super(
      `Order ${orderId} cannot be refunded: order status is "${status}" and payment status is "${paymentStatus}"`,
    );

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, OrderNotRefundableError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: this.message, field: "paymentStatus" }];
  }
}
