import type { ApiError } from "../../api/api-error.js";

export function isOrderNotRefundableError(error: ApiError | null | undefined): boolean {
  return error?.status === 409 && error.issues.some((issue) => issue.field === "paymentStatus");
}
