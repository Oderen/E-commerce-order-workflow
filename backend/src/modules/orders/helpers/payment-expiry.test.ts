import { describe, expect, it } from "vitest";

import { computePaymentExpiresAt, isPaymentWindowExpired } from "./payment-expiry.js";

describe("computePaymentExpiresAt", () => {
  it("adds the TTL in minutes to the given instant", () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");

    expect(computePaymentExpiresAt(createdAt, 10)).toEqual(new Date("2026-01-01T00:10:00.000Z"));
  });

  it("supports fractional-minute-free TTLs of any positive size", () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");

    expect(computePaymentExpiresAt(createdAt, 1)).toEqual(new Date("2026-01-01T00:01:00.000Z"));
  });
});

describe("isPaymentWindowExpired", () => {
  it("returns false while now is before the expiry instant", () => {
    const paymentExpiresAt = new Date("2026-01-01T00:10:00.000Z");
    const now = new Date("2026-01-01T00:09:59.999Z");

    expect(isPaymentWindowExpired(now, paymentExpiresAt)).toBe(false);
  });

  it("returns true exactly at the boundary (now === paymentExpiresAt)", () => {
    const paymentExpiresAt = new Date("2026-01-01T00:10:00.000Z");
    const now = new Date("2026-01-01T00:10:00.000Z");

    expect(isPaymentWindowExpired(now, paymentExpiresAt)).toBe(true);
  });

  it("returns true after the expiry instant", () => {
    const paymentExpiresAt = new Date("2026-01-01T00:10:00.000Z");
    const now = new Date("2026-01-01T00:10:00.001Z");

    expect(isPaymentWindowExpired(now, paymentExpiresAt)).toBe(true);
  });
});
