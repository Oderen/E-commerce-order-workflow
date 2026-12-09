import { CustomError } from "./custom-error.js";

export class UnprocessableEntityError extends CustomError {
  statusCode = 422;

  constructor(public message: string) {
    super(message);

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, UnprocessableEntityError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: this.message }];
  }
}
