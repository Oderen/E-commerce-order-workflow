import { OrderStatus, PaymentStatus } from "../types/enums.js";

export function statusBadgeClassName(status: string): string {
  if (status === OrderStatus.CONFIRMED || status === PaymentStatus.PAID) {
    return "status-badge status-badge--success";
  }
  if (status === PaymentStatus.FAILED) {
    return "status-badge status-badge--danger";
  }
  return "status-badge";
}
