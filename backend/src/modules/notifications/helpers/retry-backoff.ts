/**
 * Pure helpers for email retry/backoff arithmetic. No TypeORM/Express/logger
 * dependencies — see src/modules/orders/helpers/payment-expiry.ts for the sibling convention
 * this follows.
 */

export function computeNextAttemptAt(now: Date, attemptCount: number, baseDelayMs: number): Date {
  const delayMs = baseDelayMs * 2 ** (attemptCount - 1);

  return new Date(now.getTime() + delayMs);
}

export function isMaxAttemptReach(attemptCount: number, maxAttempts: number): boolean {
  return attemptCount >= maxAttempts;
}
