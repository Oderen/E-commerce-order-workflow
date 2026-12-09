import { CustomError } from "./custom-error.js";

export class ConflictError extends CustomError {
  statusCode = 409;

  constructor(public message: string) {
    super(message);

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, ConflictError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: this.message }];
  }
}
