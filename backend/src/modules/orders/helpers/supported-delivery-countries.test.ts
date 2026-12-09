import { describe, expect, it } from "vitest";

import { UnsupportedDeliveryCountryError } from "../../../common/errors/unsupported-delivery-country-error.js";
import { DeliveryCountry } from "../../../common/types/enums.js";
import {
  SUPPORTED_DELIVERY_COUNTRIES,
  assertSupportedDeliveryCountry,
  isSupportedDeliveryCountry,
} from "./supported-delivery-countries.js";

describe("SUPPORTED_DELIVERY_COUNTRIES", () => {
  it("equals [GB, IE] exactly", () => {
    expect(SUPPORTED_DELIVERY_COUNTRIES).toEqual([DeliveryCountry.GB, DeliveryCountry.IE]);
  });
});

describe("isSupportedDeliveryCountry", () => {
  it("returns true for GB", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.GB)).toBe(true);
  });

  it("returns true for IE", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.IE)).toBe(true);
  });

  it("returns false for FR", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.FR)).toBe(false);
  });

  it("returns false for DE", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.DE)).toBe(false);
  });

  it("returns false for US", () => {
    expect(isSupportedDeliveryCountry(DeliveryCountry.US)).toBe(false);
  });
});

describe("assertSupportedDeliveryCountry", () => {
  it("does not throw for GB or IE", () => {
    expect(() => assertSupportedDeliveryCountry(DeliveryCountry.GB)).not.toThrow();
    expect(() => assertSupportedDeliveryCountry(DeliveryCountry.IE)).not.toThrow();
  });

  it("throws UnsupportedDeliveryCountryError for FR", () => {
    let caught: unknown;

    try {
      assertSupportedDeliveryCountry(DeliveryCountry.FR);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(UnsupportedDeliveryCountryError);

    const error = caught as UnsupportedDeliveryCountryError;
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe(
      "Currently, we do not support order creation in your country. We apologize for the inconvenience.",
    );
    expect(error.serializeErrors()).toEqual([
      {
        message:
          "Currently, we do not support order creation in your country. We apologize for the inconvenience.",
        field: "deliveryCountry",
      },
    ]);
    expect(error.deliveryCountry).toBe(DeliveryCountry.FR);
  });
});
