import { describe, expect, it } from "vitest";

import { computeNextAttemptAt, isAttemptBudgetExhausted } from "./retry-backoff.js";

describe("computeNextAttemptAt", () => {
  it("schedules the first retry one base delay after now", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");

    expect(computeNextAttemptAt(now, 1, 5000)).toEqual(new Date("2026-01-01T00:00:05.000Z"));
  });

  it("doubles the delay for each subsequent attempt (exponential backoff)", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");

    expect(computeNextAttemptAt(now, 2, 5000)).toEqual(new Date("2026-01-01T00:00:10.000Z"));
    expect(computeNextAttemptAt(now, 3, 5000)).toEqual(new Date("2026-01-01T00:00:20.000Z"));
    expect(computeNextAttemptAt(now, 4, 5000)).toEqual(new Date("2026-01-01T00:00:40.000Z"));
  });
});

describe("isAttemptBudgetExhausted", () => {
  it("returns false while the attempt count is below the max", () => {
    expect(isAttemptBudgetExhausted(4, 5)).toBe(false);
  });

  it("returns true exactly at the boundary (attemptCount === maxAttempts)", () => {
    expect(isAttemptBudgetExhausted(5, 5)).toBe(true);
  });

  it("returns true past the boundary", () => {
    expect(isAttemptBudgetExhausted(6, 5)).toBe(true);
  });
});
