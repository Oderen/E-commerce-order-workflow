import { CustomError } from "./custom-error.js";

export class DatabaseConnectionError extends CustomError {
  reason = "Error connection to database";
  statusCode = 500;

  constructor() {
    super("Error connection to database");

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, DatabaseConnectionError.prototype);
  }

  public serializeErrors() {
    return [
      {
        message: this.reason,
      },
    ];
  }
}
