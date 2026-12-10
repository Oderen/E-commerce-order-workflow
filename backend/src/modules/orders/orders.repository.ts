import type { EntityManager } from "typeorm";

import { AppDataSource } from "../../database/data-source.js";
import { Order } from "../../database/entities/order.entity.js";
import { OrderItem } from "../../database/entities/order-item.entity.js";
import { OrderStatus, PaymentStatus } from "../../common/types/enums.js";

export interface ListOrdersOptions {
  customerId: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  limit: number;
  offset: number;
}

export class OrderComplexQueryRepository {
  async listOrdersByCustomerId(
    options: ListOrdersOptions,
  ): Promise<{ orders: (Order & { itemCount: number })[]; total: number }> {
    const repository = AppDataSource.manager.getRepository(Order);

    const qb = repository
      .createQueryBuilder("order")
      .where("order.customerId = :customerId", { customerId: options.customerId });

    if (options.status) {
      qb.andWhere("order.status = :status", { status: options.status });
    }

    if (options.paymentStatus) {
      qb.andWhere("order.paymentStatus = :paymentStatus", { paymentStatus: options.paymentStatus });
    }

    qb.orderBy("order.createdAt", "DESC").addOrderBy("order.id", "DESC");
    qb.take(options.limit).skip(options.offset);

    const [orders, total] = await qb.getManyAndCount();

    if (orders.length === 0) {
      return { orders: [], total };
    }

    // One extra aggregate query for the whole page, not a per-row join — keeps the list view
    // free of N+1 queries without pulling full line detail into memory.
    const orderIds = orders.map((order) => order.id);
    const counts = await AppDataSource.manager
      .getRepository(OrderItem)
      .createQueryBuilder("item")
      .select("item.orderId", "orderId")
      .addSelect("COUNT(*)", "count")
      .where("item.orderId IN (:...orderIds)", { orderIds })
      .groupBy("item.orderId")
      .getRawMany<{ orderId: string; count: string }>();

    const countByOrderId = new Map(counts.map((row) => [row.orderId, Number(row.count)]));

    const ordersWithCount = orders.map((order) =>
      Object.assign(order, { itemCount: countByOrderId.get(order.id) ?? 0 }),
    );

    return { orders: ordersWithCount, total };
  }

  /**
   * Claims (via FOR UPDATE SKIP LOCKED) the id of the next order whose payment window has
   * expired, locking it within the caller's own transaction so the sweep's own
   * expireOrderWithinTransaction can safely load and mutate it next. Returns null once no due
   * order remains. Raw SQL: SKIP LOCKED plus an enum IN-list isn't cleanly expressible via
   * TypeORM's `.find()`/query builder lock API.
   */
  async claimNextDueOrderId(manager: EntityManager): Promise<string | null> {
    const rows: { id: string }[] = await manager.query(
      `SELECT id FROM orders
       WHERE status = 'pending'::orders_status_enum
         AND "paymentStatus" IN ('pending'::orders_paymentstatus_enum, 'failed'::orders_paymentstatus_enum)
         AND "paymentExpiresAt" <= now()
       ORDER BY "paymentExpiresAt" ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
    );

    return rows[0]?.id ?? null;
  }
}

export const orderComplexQueryRepository = new OrderComplexQueryRepository();
