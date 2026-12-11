import { describe, expect, it } from "vitest";

import { applyPercentage } from "./apply-percentage.js";

describe("applyPercentage", () => {
  it("returns 0 for a 0% discount", () => {
    expect(applyPercentage(10_000, 0)).toBe(0);
  });

  it("returns the full value for a 100% discount", () => {
    expect(applyPercentage(10_000, 100)).toBe(10_000);
  });

  it("computes an exact percentage with no rounding needed", () => {
    expect(applyPercentage(10_000, 10)).toBe(1_000);
  });

  it("rounds half-up on exact .5 boundaries", () => {
    // 150 * 50 = 7500 -> (7500 + 50) / 100 = 75.5 -> floor = 75
    expect(applyPercentage(150, 50)).toBe(75);
    // 101 * 50 = 5050 -> (5050 + 50) / 100 = 51.0 -> floor = 51 (exact half rounds up)
    expect(applyPercentage(101, 50)).toBe(51);
  });

  it("rounds down when the fractional part is below .5", () => {
    // 333 * 15 = 4995 -> (4995 + 50) / 100 = 50.45 -> floor = 50
    expect(applyPercentage(333, 15)).toBe(50);
  });

  it("handles a value of 0 minor units", () => {
    expect(applyPercentage(0, 25)).toBe(0);
  });
});
