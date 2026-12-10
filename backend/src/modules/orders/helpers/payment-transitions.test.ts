import { describe, expect, it } from "vitest";

import { OrderStatus, PaymentOutcome, PaymentStatus } from "../../../common/types/enums.js";
import { expiredStates, isOrderPayable, nextStatesForOutcome } from "./payment-transitions.js";

describe("isOrderPayable", () => {
  it("returns true for pending order with pending payment", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.PENDING)).toBe(true);
  });

  it("returns true for pending order with failed payment", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.FAILED)).toBe(true);
  });

  it("returns false for pending order with paid payment", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.PAID)).toBe(false);
  });

  it("returns false for pending order with expired payment", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.EXPIRED)).toBe(false);
  });

  it("returns false for pending order with refunded payment", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.REFUNDED)).toBe(false);
  });

  it("returns false for confirmed order with paid payment", () => {
    expect(isOrderPayable(OrderStatus.CONFIRMED, PaymentStatus.PAID)).toBe(false);
  });

  it("returns false for cancelled order with pending payment", () => {
    expect(isOrderPayable(OrderStatus.CANCELLED, PaymentStatus.PENDING)).toBe(false);
  });

  it("returns false for expired order with pending payment", () => {
    expect(isOrderPayable(OrderStatus.EXPIRED, PaymentStatus.PENDING)).toBe(false);
  });

  it("returns false for expired order with expired payment", () => {
    expect(isOrderPayable(OrderStatus.EXPIRED, PaymentStatus.EXPIRED)).toBe(false);
  });

  it("returns true for pending order with failed payment", () => {
    expect(isOrderPayable(OrderStatus.PENDING, PaymentStatus.FAILED)).toBe(true);
  });
});

describe("nextStatesForOutcome", () => {
  it("returns confirmed/paid for SUCCESS", () => {
    expect(nextStatesForOutcome(PaymentOutcome.SUCCESS)).toEqual({
      status: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.PAID,
    });
  });

  it("returns pending/failed for FAILURE", () => {
    expect(nextStatesForOutcome(PaymentOutcome.FAILURE)).toEqual({
      status: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.FAILED,
    });
  });
});

describe("expiredStates", () => {
  it("returns expired/expired", () => {
    expect(expiredStates()).toEqual({
      status: OrderStatus.EXPIRED,
      paymentStatus: PaymentStatus.EXPIRED,
    });
  });
});
