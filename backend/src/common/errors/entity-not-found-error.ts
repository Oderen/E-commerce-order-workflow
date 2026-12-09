import { CustomError } from "./custom-error.js";

export class EntityNotFoundError extends CustomError {
  statusCode = 404;

  constructor(public message: string) {
    super(message);

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, EntityNotFoundError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: this.message }];
  }
}
