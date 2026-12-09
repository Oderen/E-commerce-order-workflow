import { describe, expect, it } from "vitest";

import { UnprocessableEntityError } from "../../../../common/errors/unprocessable-entity-error.js";
import { DeliveryCountry } from "../../../../common/types/enums.js";
import { getVatRateBps } from "./vat-rates.js";

describe("getVatRateBps", () => {
  it("returns 2000 for GB", () => {
    expect(getVatRateBps(DeliveryCountry.GB)).toBe(2000);
  });

  it("returns 2300 for IE", () => {
    expect(getVatRateBps(DeliveryCountry.IE)).toBe(2300);
  });

  it("throws UnprocessableEntityError for FR", () => {
    expect(() => getVatRateBps(DeliveryCountry.FR)).toThrow(UnprocessableEntityError);
  });
});
