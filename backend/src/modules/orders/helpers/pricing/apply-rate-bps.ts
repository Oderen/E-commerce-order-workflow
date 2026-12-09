/** Half-up rounding of (value * rateBps / 10000) using integer math only. */
export function applyRateBps(valueMinor: number, rateBps: number): number {
  return Math.floor((valueMinor * rateBps + 5000) / 10000);
}
