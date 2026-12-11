import { describe, expect, it } from "vitest";

import { UnsupportedDeliveryCountryError } from "../../../common/errors/unsupported-delivery-country-error.js";
import { DeliveryCountry } from "../../../common/types/enums.js";
import {
  assertSupportedDeliveryCountry,
  isSupportedDeliveryCountry,
} from "./supported-delivery-countries.js";

describe("isSupportedDeliveryCountry", () => {
  it("returns true for GB", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.GB)).toBe(true);
  });

  it("returns true for IE", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.IE)).toBe(true);
  });

  it("returns false for a country outside the UK/Ireland scope", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.FR)).toBe(false);
  });
});

describe("assertSupportedDeliveryCountry", () => {
  it("does not throw for GB or IE", () => {
    expect(() => assertSupportedDeliveryCountry(DeliveryCountry.GB)).not.toThrow();
    expect(() => assertSupportedDeliveryCountry(DeliveryCountry.IE)).not.toThrow();
  });

  it("throws UnsupportedDeliveryCountryError for an unsupported country", () => {
    expect(() => assertSupportedDeliveryCountry(DeliveryCountry.FR)).toThrow(
      UnsupportedDeliveryCountryError,
    );
  });
});
