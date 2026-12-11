import { describe, expect, it } from "vitest";

import { computePaymentExpiresAt, isPaymentWindowExpired } from "./payment-expiry.js";

describe("computePaymentExpiresAt", () => {
  it("adds the TTL in minutes to the creation time", () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");

    expect(computePaymentExpiresAt(createdAt, 10)).toEqual(new Date("2026-01-01T00:10:00.000Z"));
  });

  it("supports a zero-minute TTL", () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");

    expect(computePaymentExpiresAt(createdAt, 0)).toEqual(createdAt);
  });
});

describe("isPaymentWindowExpired", () => {
  it("returns false while now is before the expiry time", () => {
    const paymentExpiresAt = new Date("2026-01-01T00:10:00.000Z");
    const now = new Date("2026-01-01T00:09:59.999Z");

    expect(isPaymentWindowExpired(now, paymentExpiresAt)).toBe(false);
  });

  it("returns true exactly at the expiry boundary", () => {
    const paymentExpiresAt = new Date("2026-01-01T00:10:00.000Z");

    expect(isPaymentWindowExpired(paymentExpiresAt, paymentExpiresAt)).toBe(true);
  });

  it("returns true once now is past the expiry time", () => {
    const paymentExpiresAt = new Date("2026-01-01T00:10:00.000Z");
    const now = new Date("2026-01-01T00:10:00.001Z");

    expect(isPaymentWindowExpired(now, paymentExpiresAt)).toBe(true);
  });
});
