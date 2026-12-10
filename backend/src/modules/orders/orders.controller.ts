import type { Request, Response } from "express";

import { ordersService } from "./orders.service.js";
import type { CreateOrderInput } from "./types/create-order-input.type.js";
import type {
  ListOrdersQuery,
  OrderRequestBody,
  SimulatePaymentBody,
} from "./orders.validators.js";

function formatToCreateOrderInput(req: Request): CreateOrderInput {
  const body = req.body as OrderRequestBody;
  return {
    email: body.email,
    items: body.items,
    couponCode: body.couponCode ?? undefined,
  };
}

export async function quoteOrderHandler(req: Request, res: Response): Promise<void> {
  const result = await ordersService.quoteOrder(formatToCreateOrderInput(req));

  res.status(200).send({ data: result });
}

export async function createOrderHandler(req: Request, res: Response): Promise<void> {
  const result = await ordersService.createOrder(formatToCreateOrderInput(req));

  res.status(201).location(`/api/orders/${result.id}`).send({ data: result });
}

export async function getOrderByIdHandler(_req: Request, res: Response): Promise<void> {
  const params = res.locals.params as { id: string };
  const result = await ordersService.getOrderById(params.id);

  res.status(200).send({ data: result });
}

export async function simulatePaymentHandler(req: Request, res: Response): Promise<void> {
  const params = res.locals.params as { id: string };
  const body = req.body as SimulatePaymentBody;

  const result = await ordersService.simulatePayment({
    orderId: params.id,
    outcome: body.outcome,
  });

  res.status(200).send({ data: result });
}

export async function requestRefundHandler(_req: Request, res: Response): Promise<void> {
  const params = res.locals.params as { id: string };

  const result = await ordersService.requestRefund({ orderId: params.id });

  res.status(200).send({ data: result });
}

export async function listOrdersHandler(_req: Request, res: Response): Promise<void> {
  const query = res.locals.query as ListOrdersQuery;
  const { email, status, paymentStatus } = query;
  const limit = query.limit ?? 20;
  const offset = query.offset ?? 0;

  const result = await ordersService.listOrders({ email, status, paymentStatus, limit, offset });

  res.status(200).send({
    data: result.orders,
    meta: { total: result.total, limit: result.limit, offset: result.offset },
  });
}
