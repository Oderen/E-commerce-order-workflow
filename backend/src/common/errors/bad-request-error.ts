import { CustomError } from "./custom-error.js";

export class BadRequestError extends CustomError {
  statusCode = 400;

  constructor(public message: string) {
    super(message);

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, BadRequestError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: this.message }];
  }
}
