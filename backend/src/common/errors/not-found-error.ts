import { CustomError } from "./custom-error.js";

export class NotFoundError extends CustomError {
  statusCode = 404;

  constructor() {
    super("Route not found");

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: "Not Found" }];
  }
}
