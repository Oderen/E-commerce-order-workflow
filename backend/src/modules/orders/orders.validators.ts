import { z } from "zod";

import { OrderStatus, PaymentOutcome, PaymentStatus } from "../../common/types/enums.js";

export const MAX_LINE_QUANTITY = 999;
export const MAX_CART_LINES = 50;

const orderItemSchema = z.object({
  productId: z
    .string()
    .trim()
    .min(1, "productId must be a non-empty string")
    .max(64, "productId must be a non-empty string"),
  quantity: z.coerce
    .number({ message: `quantity must be an integer between 1 and ${MAX_LINE_QUANTITY}` })
    .int(`quantity must be an integer between 1 and ${MAX_LINE_QUANTITY}`)
    .min(1, `quantity must be an integer between 1 and ${MAX_LINE_QUANTITY}`)
    .max(MAX_LINE_QUANTITY, `quantity must be an integer between 1 and ${MAX_LINE_QUANTITY}`),
});

export const orderRequestSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("email must be a valid email address").max(255),

    items: z
      .array(orderItemSchema)
      .min(1, `There must be at least 1 product in the shopping cart`)
      .max(MAX_CART_LINES, `Too many items in the shopping cart. Maximum limit: ${MAX_CART_LINES}`),

    couponCode: z.string().trim().min(1).max(64).optional().nullable(),
  })
  .strict()
  .refine(
    (value) => {
      const ids = value.items.map((item) => item.productId);
      return new Set(ids).size === ids.length;
    },
    { message: "Duplicate productId entries are not allowed", path: ["items"] },
  );

export type OrderRequestBody = z.infer<typeof orderRequestSchema>;

export const createOrderSchema = orderRequestSchema;
export const quoteOrderSchema = orderRequestSchema;

export const getOrderByIdParamsSchema = z.object({
  id: z.string().uuid("id must be a valid UUID"),
});

export const listOrdersQuerySchema = z.object({
  email: z.string().trim().toLowerCase().email("email must be a valid email address").max(255),

  status: z
    .enum(Object.values(OrderStatus) as [OrderStatus, ...OrderStatus[]], {
      message: `status must be one of: ${Object.values(OrderStatus).join(", ")}`,
    })
    .optional(),

  paymentStatus: z
    .enum(Object.values(PaymentStatus) as [PaymentStatus, ...PaymentStatus[]], {
      message: `paymentStatus must be one of: ${Object.values(PaymentStatus).join(", ")}`,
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

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

export const simulatePaymentParamsSchema = z.object({
  id: z.string().uuid("id must be a valid UUID"),
});

export const simulatePaymentSchema = z
  .object({
    outcome: z.enum(Object.values(PaymentOutcome) as [PaymentOutcome, ...PaymentOutcome[]], {
      message: `outcome must be one of: ${Object.values(PaymentOutcome).join(", ")}`,
    }),
  })
  .strict();

export type SimulatePaymentBody = z.infer<typeof simulatePaymentSchema>;

export const refundOrderParamsSchema = z.object({
  id: z.string().uuid("id must be a valid UUID"),
});

export const refundOrderSchema = z.object({}).strict().default({});
