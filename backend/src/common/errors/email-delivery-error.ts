import { CustomError } from "./custom-error.js";

export class EmailDeliveryError extends CustomError {
  // Unused in this slice: this error never reaches HTTP — it is thrown/caught entirely inside
  // EmailService.sendPendingEmails, which never propagates it past its own per-notification
  // try/catch.
  statusCode = 502;

  constructor(message: string) {
    super(message);

    // This insures that typescript will interpret the class type properly
    Object.setPrototypeOf(this, EmailDeliveryError.prototype);
  }

  public serializeErrors(): { message: string; field?: string }[] {
    return [{ message: this.message }];
  }
}
