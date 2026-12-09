import type { ApiError } from "../../api/api-error.js";

export function isUnsupportedDeliveryCountryError(error: ApiError | null | undefined): boolean {
  return error?.status === 422 && error.issues.some((issue) => issue.field === "deliveryCountry");
}
