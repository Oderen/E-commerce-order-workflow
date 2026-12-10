import { Router } from "express";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../common/middlewares/validate.middleware.js";
import {
  createOrderHandler,
  getOrderByIdHandler,
  listOrdersHandler,
  quoteOrderHandler,
  requestRefundHandler,
  simulatePaymentHandler,
} from "./orders.controller.js";
import {
  createOrderSchema,
  getOrderByIdParamsSchema,
  listOrdersQuerySchema,
  quoteOrderSchema,
  refundOrderParamsSchema,
  refundOrderSchema,
  simulatePaymentParamsSchema,
  simulatePaymentSchema,
} from "./orders.validators.js";

export const ordersRouter = Router();

ordersRouter.get("/", validateQuery(listOrdersQuerySchema), listOrdersHandler);
ordersRouter.get("/:id", validateParams(getOrderByIdParamsSchema), getOrderByIdHandler);

ordersRouter.post("/quote", validateBody(quoteOrderSchema), quoteOrderHandler);
ordersRouter.post("/", validateBody(createOrderSchema), createOrderHandler);

ordersRouter.post(
  "/:id/payments",
  validateParams(simulatePaymentParamsSchema),
  validateBody(simulatePaymentSchema),
  simulatePaymentHandler,
);

ordersRouter.post(
  "/:id/refunds",
  validateParams(refundOrderParamsSchema),
  validateBody(refundOrderSchema),
  requestRefundHandler,
);
