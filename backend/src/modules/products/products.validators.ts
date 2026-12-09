import { z } from "zod";

import { ProductCategory } from "../../common/types/enums.js";

export const listProductsQuerySchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("email must be a valid email address")
    .max(255)
    .optional(),

  category: z
    .enum(Object.values(ProductCategory) as [ProductCategory, ...ProductCategory[]], {
      message: `category must be one of: ${Object.values(ProductCategory).join(", ")}`,
    })
    .optional(),

  limit: z.coerce
    .number({ message: "limit must be an integer between 1 and 100" })
    .int("limit must be an integer between 1 and 100")
    .min(1, "limit must be an integer between 1 and 100")
    .max(100, "limit must be an integer between 1 and 100")
    .optional(),

  offset: z.coerce
    .number({ message: "offset must be an integer >= 0" })
    .int("offset must be an integer >= 0")
    .min(0, "offset must be an integer >= 0")
    .optional(),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
