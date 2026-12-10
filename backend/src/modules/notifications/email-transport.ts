import { ENV_VARS } from "../../common/config/env.js";
import { logger } from "../../common/config/logger.js";
import { EmailDeliveryError } from "../../common/errors/email-delivery-error.js";
import type { RenderedEmail } from "./types/rendered-email.type.js";

export interface EmailTransport {
  send(email: RenderedEmail): Promise<void>;
}

export class SimulatedEmailTransport implements EmailTransport {
  async send(email: RenderedEmail): Promise<void> {
    if (Math.random() < ENV_VARS.email.simulatedFailureRate) {
      throw new EmailDeliveryError(`Simulated delivery failure sending email to ${email.to}`);
    }

    logger.info({
      requestType: "email-sent-simulated",
      to: email.to,
      subject: email.subject,
    });
  }
}

export const emailTransport = new SimulatedEmailTransport();
