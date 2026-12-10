import { In, type EntityManager } from "typeorm";

import { AppDataSource } from "../../database/data-source.js";
import { logger } from "../../common/config/logger.js";
import { ordersExpiredTotal } from "../../common/config/metrics.js";
import { Customer } from "../../database/entities/customer.entity.js";
import { Order } from "../../database/entities/order.entity.js";
import { OrderItem } from "../../database/entities/order-item.entity.js";
import { Product } from "../../database/entities/product.entity.js";
import { expiredStates } from "./helpers/payment-transitions.js";
import { orderComplexQueryRepository } from "./orders.repository.js";

export class OrderExpiryService {
  /**
   * Claims and expires up to `limit` orders whose payment window has elapsed. Each order is
   * claimed and expired in its own transaction, so one order's failure cannot roll back another
   * order's otherwise-successful expiry. Stops early once no due order remains.
   */
  async sweep(limit: number): Promise<{ expiredCount: number; errorCount: number }> {
    let expiredCount = 0;
    let errorCount = 0;

    for (let i = 0; i < limit; i++) {
      try {
        const didExpire = await AppDataSource.transaction(async (manager) => {
          const orderId = await orderComplexQueryRepository.claimNextDueOrderId(manager);

          if (!orderId) {
            return false;
          }

          // Relations must be omitted here for the same reason as simulatePayment's locked read
          // in orders.service.ts: Postgres rejects SELECT ... FOR UPDATE against queries that
          // outer-join nullable relations.
          const order = await manager.getRepository(Order).findOne({
            where: { id: orderId },
            lock: { mode: "pessimistic_write" },
          });

          if (!order) {
            return false;
          }

          await this.expireOrderWithinTransaction(manager, order);
          return true;
        });

        if (!didExpire) {
          break;
        }

        expiredCount++;
      } catch (err) {
        errorCount++;
        logger.error({
          requestType: "order-expiry-error",
          error: err instanceof Error ? (err.stack ?? err.message) : String(err),
        });
      }
    }

    return { expiredCount, errorCount };
  }

  /**
   * Expires a single already-locked order within the caller's own transaction: flips it to
   * expired/expired, releases its reserved stock, and records the abandonment against the
   * customer. Also used directly by orders.service.ts's simulatePayment when a payment attempt
   * discovers the window has already elapsed.
   */
  async expireOrderWithinTransaction(manager: EntityManager, order: Order): Promise<void> {
    const { status, paymentStatus } = expiredStates();
    order.status = status;
    order.paymentStatus = paymentStatus;
    await manager.save(order);

    const items = await manager.getRepository(OrderItem).find({ where: { orderId: order.id } });

    if (items.length > 0) {
      const productIds = items.map((item) => item.productId);
      const quantityByProductId = new Map(items.map((item) => [item.productId, item.quantity]));

      // Sorted id order matches the lock ordering used by orders.service.ts's resolveOrder, to
      // avoid deadlocking against a concurrent createOrder/expiry on the same products.
      const products = await manager.getRepository(Product).find({
        where: { id: In(productIds) },
        order: { id: "ASC" },
        lock: { mode: "pessimistic_write" },
      });

      for (const product of products) {
        product.inStock = product.inStock + (quantityByProductId.get(product.id) ?? 0);
      }

      await manager.save(products);
    }

    const customer = await manager.getRepository(Customer).findOne({
      where: { id: order.customerId },
      lock: { mode: "pessimistic_write" },
    });

    if (customer) {
      customer.abandonedOrdersCount += 1;
      await manager.save(customer);
    }

    logger.info({
      requestType: "order-expired",
      orderId: order.id,
      customerId: order.customerId,
    });

    ordersExpiredTotal.inc();
  }
}

export const orderExpiryService = new OrderExpiryService();
