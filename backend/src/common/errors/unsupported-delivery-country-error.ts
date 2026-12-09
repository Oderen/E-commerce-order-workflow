import { CustomError } from "./custom-error.js";

export const UNSUPPORTED_DELIVERY_COUNTRY_MESSAGE =
  "Currently, we do not support order creation in your country. We apologize for the inconvenience.";

export class UnsupportedDeliveryCountryError extends CustomError {
  statusCode = 422;

  constructor(public readonly deliveryCountry: string) {
    super(UNSUPPORTED_DELIVERY_COUNTRY_MESSAGE);

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, UnsupportedDeliveryCountryError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: UNSUPPORTED_DELIVERY_COUNTRY_MESSAGE, field: "deliveryCountry" }];
  }
}
