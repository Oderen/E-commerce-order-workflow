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
} from "./orders.controller.js";
import {
  createOrderSchema,
  getOrderByIdParamsSchema,
  listOrdersQuerySchema,
  quoteOrderSchema,
} from "./orders.validators.js";

export const ordersRouter = Router();

ordersRouter.get("/", validateQuery(listOrdersQuerySchema), listOrdersHandler);
ordersRouter.get("/:id", validateParams(getOrderByIdParamsSchema), getOrderByIdHandler);

ordersRouter.post("/quote", validateBody(quoteOrderSchema), quoteOrderHandler);
ordersRouter.post("/", validateBody(createOrderSchema), createOrderHandler);
