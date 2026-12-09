import { UnsupportedDeliveryCountryError } from "../../../common/errors/unsupported-delivery-country-error.js";
import { DeliveryCountry } from "../../../common/types/enums.js";

export const SUPPORTED_DELIVERY_COUNTRIES: readonly DeliveryCountry[] = [
  DeliveryCountry.GB,
  DeliveryCountry.IE,
];

export function isSupportedDeliveryCountry(country: DeliveryCountry): boolean {
  return SUPPORTED_DELIVERY_COUNTRIES.includes(country);
}

export function assertSupportedDeliveryCountry(country: DeliveryCountry): void {
  if (!isSupportedDeliveryCountry(country)) {
    throw new UnsupportedDeliveryCountryError(country);
  }
}
