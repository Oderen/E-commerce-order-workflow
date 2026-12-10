/**
 * Pure helpers for order payment-window expiry arithmetic. No TypeORM/Express/logger
 * dependencies — see src/modules/orders/pricing/ for the sibling convention this follows.
 */

const MS_PER_MINUTE = 60_000;

export function computePaymentExpiresAt(createdAt: Date, ttlMinutes: number): Date {
  return new Date(createdAt.getTime() + ttlMinutes * MS_PER_MINUTE);
}

export function isPaymentWindowExpired(now: Date, paymentExpiresAt: Date): boolean {
  return now.getTime() >= paymentExpiresAt.getTime();
}
