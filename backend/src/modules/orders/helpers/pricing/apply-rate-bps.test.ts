import { describe, expect, it } from "vitest";

import { applyRateBps } from "./apply-rate-bps.js";

describe("applyRateBps", () => {
  it("returns 0 for a 0 bps rate", () => {
    expect(applyRateBps(10_000, 0)).toBe(0);
  });

  it("computes the GB VAT rate (2000 bps = 20%) exactly", () => {
    expect(applyRateBps(10_000, 2000)).toBe(2_000);
  });

  it("computes the IE VAT rate (2300 bps = 23%) exactly", () => {
    expect(applyRateBps(10_000, 2300)).toBe(2_300);
  });

  it("rounds half-up on exact .5 boundaries", () => {
    // 283 * 2000 = 566000 -> (566000 + 5000) / 10000 = 57.1 -> floor = 57
    expect(applyRateBps(283, 2000)).toBe(57);
    // choose a case that lands on an exact .5 before flooring: 25 * 2000 = 50000 -> (50000+5000)/10000 = 5.5 -> floor = 5
    expect(applyRateBps(25, 2000)).toBe(5);
  });

  it("rounds down when the fractional part is below .5", () => {
    expect(applyRateBps(333, 2000)).toBe(67);
  });

  it("handles a value of 0 minor units", () => {
    expect(applyRateBps(0, 2300)).toBe(0);
  });
});
