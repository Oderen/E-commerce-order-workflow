import { CustomError } from "./custom-error.js";

export class NotAuthorizedError extends CustomError {
  statusCode = 401;

  constructor() {
    super("Not authorized");

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, NotAuthorizedError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: "Not authorized" }];
  }
}
