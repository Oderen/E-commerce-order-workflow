import type { Request, Response } from "express";

import { productsService } from "./products.service.js";
import type { ListProductsQuery } from "./products.validators.js";

export async function listProductsHandler(_req: Request, res: Response): Promise<void> {
  const query = res.locals.query as ListProductsQuery;
  const { email, category } = query;
  const limit = query.limit ?? 50;
  const offset = query.offset ?? 0;

  const result = await productsService.listProducts({ email, category, limit, offset });

  res.status(200).send({
    data: result.products,
    meta: {
      total: result.total,
      limit: result.limit,
      offset: result.offset,
      customer: result.customer,
    },
  });
}
