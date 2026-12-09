import { Router } from "express";

import { validateQuery } from "../../common/middlewares/validate.middleware.js";
import { listProductsHandler } from "./products.controller.js";
import { listProductsQuerySchema } from "./products.validators.js";

export const productsRouter = Router();

productsRouter.get("/", validateQuery(listProductsQuerySchema), listProductsHandler);
