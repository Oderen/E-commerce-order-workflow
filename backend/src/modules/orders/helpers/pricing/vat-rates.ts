import { UnprocessableEntityError } from "../../../../common/errors/unprocessable-entity-error.js";
import { DeliveryCountry } from "../../../../common/types/enums.js";

export const VAT_RATE_BPS: Readonly<Partial<Record<DeliveryCountry, number>>> = {
  [DeliveryCountry.GB]: 2000,
  [DeliveryCountry.IE]: 2300,
};

export function getVatRateBps(country: DeliveryCountry): number {
  const rate = VAT_RATE_BPS[country];

  if (rate === undefined) {
    throw new UnprocessableEntityError(`Delivery country ${country} is not supported`);
  }

  return rate;
}
