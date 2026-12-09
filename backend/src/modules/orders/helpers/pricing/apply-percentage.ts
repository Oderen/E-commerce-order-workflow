/** Half-up rounding of (value * percent / 100) using integer math only — no float drift. */
export function applyPercentage(valueMinor: number, percent: number): number {
  return Math.floor((valueMinor * percent + 50) / 100);
}
