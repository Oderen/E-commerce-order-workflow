import { describe, expect, it } from "vitest";

import { OrderStatus, PaymentStatus } from "../../../common/types/enums.js";
import {
  expiredStates,
  getRefundStates,
  isOrderPayable,
  isOrderRefundable,
} from "./payment-transitions.js";

describe("isOrderPayable", () => {
  it("returns true for pending/pending", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.PENDING)).toBe(true);
  });

  it("returns true for pending/failed", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.FAILED)).toBe(true);
  });

  it("returns false for confirmed/paid", () => {
    expect(isOrderPayable(OrderStatus.CONFIRMED, PaymentStatus.PAID)).toBe(false);
  });

  it("returns false for expired/expired", () => {
    expect(isOrderPayable(OrderStatus.EXPIRED, PaymentStatus.EXPIRED)).toBe(false);
  });
});

describe("expiredStates", () => {
  it("returns the expired status/paymentStatus pair", () => {
    expect(expiredStates()).toEqual({
      status: OrderStatus.EXPIRED,
      paymentStatus: PaymentStatus.EXPIRED,
    });
  });
});

describe("isOrderRefundable", () => {
  it("returns true for confirmed/paid", () => {
    expect(isOrderRefundable(OrderStatus.CONFIRMED, PaymentStatus.PAID)).toBe(true);
  });

  it("returns false for confirmed/refunded", () => {
    expect(isOrderRefundable(OrderStatus.CONFIRMED, PaymentStatus.REFUNDED)).toBe(false);
  });

  it("returns false for pending/pending", () => {
    expect(isOrderRefundable(OrderStatus.PENDING, PaymentStatus.PENDING)).toBe(false);
  });

  it("returns false for pending/failed", () => {
    expect(isOrderRefundable(OrderStatus.PENDING, PaymentStatus.FAILED)).toBe(false);
  });

  it("returns false for pending/paid", () => {
    expect(isOrderRefundable(OrderStatus.PENDING, PaymentStatus.PAID)).toBe(false);
  });

  it("returns false for expired/expired", () => {
    expect(isOrderRefundable(OrderStatus.EXPIRED, PaymentStatus.EXPIRED)).toBe(false);
  });

  it("returns false for cancelled/pending", () => {
    expect(isOrderRefundable(OrderStatus.CANCELLED, PaymentStatus.PENDING)).toBe(false);
  });
});

describe("getRefundStates", () => {
  it("returns the refunded status/paymentStatus pair", () => {
    expect(getRefundStates()).toEqual({
      status: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.REFUNDED,
    });
  });
});
