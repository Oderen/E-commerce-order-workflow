import { OrderStatus, PaymentOutcome, PaymentStatus } from "../../../common/types/enums.js";

export function isOrderPayable(status: OrderStatus, paymentStatus: PaymentStatus): boolean {
  return (
    status === OrderStatus.PENDING &&
    (paymentStatus === PaymentStatus.PENDING || paymentStatus === PaymentStatus.FAILED)
  );
}

export function getPaymentStatuseBasedOnOutcome(outcome: PaymentOutcome): {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
} {
  if (outcome === PaymentOutcome.SUCCESS) {
    return { status: OrderStatus.CONFIRMED, paymentStatus: PaymentStatus.PAID };
  }

  return { status: OrderStatus.PENDING, paymentStatus: PaymentStatus.FAILED };
}

export function expiredStates(): {
  status: OrderStatus.EXPIRED;
  paymentStatus: PaymentStatus.EXPIRED;
} {
  return { status: OrderStatus.EXPIRED, paymentStatus: PaymentStatus.EXPIRED };
}

export function isOrderRefundable(status: OrderStatus, paymentStatus: PaymentStatus): boolean {
  return status === OrderStatus.CONFIRMED && paymentStatus === PaymentStatus.PAID;
}

export function getRefundStates(): {
  status: OrderStatus.CONFIRMED;
  paymentStatus: PaymentStatus.REFUNDED;
} {
  return { status: OrderStatus.CONFIRMED, paymentStatus: PaymentStatus.REFUNDED };
}
