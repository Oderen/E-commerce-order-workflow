import type { Request } from "express";

export default interface ExtendedExpressRequest extends Request {
  requestId: string;
}
