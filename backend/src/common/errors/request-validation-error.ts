import { CustomError } from "./custom-error.js";

import type { RequestValidationIssue } from "../types/request-validation-issue.interface.js";

export class RequestValidationError extends CustomError {
  statusCode = 400;

  constructor(public errors: RequestValidationIssue[]) {
    super("Invalid arguments");

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, RequestValidationError.prototype);
  }

  public serializeErrors() {
    return this.errors;
  }
}
