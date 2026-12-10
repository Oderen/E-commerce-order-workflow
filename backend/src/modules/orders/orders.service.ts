import { randomUUID } from "node:crypto";
import { In, type EntityManager } from "typeorm";

import { AppDataSource } from "../../database/data-source.js";
import { ConflictError } from "../../common/errors/conflict-error.js";
import { EntityNotFoundError } from "../../common/errors/entity-not-found-error.js";
import { OrderNotPayableError } from "../../common/errors/order-not-payable-error.js";
import { OrderNotRefundableError } from "../../common/errors/order-not-refundable-error.js";
import { UnprocessableEntityError } from "../../common/errors/unprocessable-entity-error.js";
import { ENV_VARS } from "../../common/config/env.js";
import { orderPaymentAttemptsTotal, orderRefundsTotal } from "../../common/config/metrics.js";
import { logger } from "../../common/config/logger.js";
import {
  OrderCurrency,
  OrderStatus,
  type PaymentOutcome,
  PaymentStatus,
} from "../../common/types/enums.js";
import type { Customer } from "../../database/entities/customer.entity.js";
import { DiscountCoupon } from "../../database/entities/discount-coupon.entity.js";
import { Order } from "../../database/entities/order.entity.js";
import { OrderItem } from "../../database/entities/order-item.entity.js";
import { Product } from "../../database/entities/product.entity.js";
import { customerComplexQueryRepository } from "../customers/customers.repository.js";
import { emailNotificationService } from "../notifications/notifications.service.js";
import { priceForCurrency } from "../products/helpers/price-for-currency.helper.js";
import { orderExpiryService } from "./order-expiry.service.js";
import { computePaymentExpiresAt, isPaymentWindowExpired } from "./helpers/payment-expiry.js";
import {
  isOrderPayable,
  isOrderRefundable,
  getPaymentStatuseBasedOnOutcome,
  getRefundStates,
} from "./helpers/payment-transitions.js";
import { resolveCoupon } from "./helpers/resolve-coupon.helper.js";
import { assertSupportedDeliveryCountry } from "./helpers/supported-delivery-countries.js";
import { formatToOrderDto } from "./helpers/to-order-dto.helper.js";
import { formatToOrderQuoteDto } from "./helpers/to-order-quote-dto.helper.js";
import { formatToOrderSummaryDto } from "./helpers/to-order-summary-dto.helper.js";
import { orderComplexQueryRepository } from "./orders.repository.js";
import {
  priceOrder,
  type PricedOrder,
  type PricingLineInput,
} from "./helpers/pricing/price-order.js";
import type { CreateOrderInput } from "./types/create-order-input.type.js";
import type { ListOrdersInput } from "./types/list-orders-input.type.js";
import type { OrderDto } from "./types/order-dto.type.js";
import type { OrderQuoteDto } from "./types/order-quote-dto.type.js";
import type { OrderSummaryDto } from "./types/order-summary-dto.type.js";

export class OrdersService {
  async quoteOrder(input: CreateOrderInput): Promise<OrderQuoteDto> {
    const { customer, priced } = await this.resolveOrder(input, AppDataSource.manager, {
      lock: false,
    });

    return formatToOrderQuoteDto(priced, customer);
  }

  async createOrder(input: CreateOrderInput): Promise<OrderDto> {
    const order = await AppDataSource.transaction(async (manager) => {
      const { customer, priced, products } = await this.resolveOrder(input, manager, {
        lock: true,
      });

      const productsById = new Map(products.map((product) => [product.id, product]));

      for (const line of priced.lines) {
        const product = productsById.get(line.productId) as Product;
        product.inStock = product.inStock - line.quantity;
      }

      await manager.save(Array.from(productsById.values()));

      const newOrder = new Order();
      newOrder.id = randomUUID();
      newOrder.customer = customer;
      newOrder.customerId = customer.id;
      newOrder.customerEmail = customer.email;
      newOrder.deliveryCountry = priced.deliveryCountry;
      newOrder.currency = priced.currency as OrderCurrency;
      newOrder.vatRateBps = priced.vatRateBps;
      newOrder.status = OrderStatus.PENDING;
      newOrder.paymentStatus = PaymentStatus.PENDING;
      newOrder.paymentExpiresAt = computePaymentExpiresAt(
        new Date(),
        ENV_VARS.orders.paymentTtlMinutes,
      );
      newOrder.subtotalNetMinor = priced.subtotalNetMinor;
      newOrder.discountTotalMinor = priced.discountTotalMinor;
      newOrder.taxableNetMinor = priced.taxableNetMinor;
      newOrder.vatTotalMinor = priced.vatTotalMinor;
      newOrder.totalPayableMinor = priced.totalPayableMinor;
      newOrder.appliedCouponId = priced.appliedCoupon?.couponId ?? null;
      newOrder.appliedCouponCode = priced.appliedCoupon?.code ?? null;
      newOrder.appliedCouponDiscountPercentage = priced.appliedCoupon?.discountPercentage ?? null;
      newOrder.appliedCouponCategory = priced.appliedCoupon?.category ?? null;

      // Saved as two explicit steps (order, then items) rather than relying on the OneToMany
      // cascade: on this TypeORM version, cascading a save from a brand-new parent with an
      // app-assigned (non-generated) UUID primary key silently skipped the parent INSERT while
      // still attempting the child INSERT, which only surfaces as an FK violation on order_items.
      const savedOrder = await manager.save(newOrder);

      const items = priced.lines.map((line) => {
        const item = new OrderItem();
        item.id = randomUUID();
        item.order = savedOrder;
        item.orderId = savedOrder.id;
        item.productId = line.productId;
        item.product = productsById.get(line.productId) as Product;
        item.productName = line.productName;
        item.productCategory = line.productCategory;
        item.quantity = line.quantity;
        item.unitPriceNetMinor = line.unitPriceNetMinor;
        item.currency = line.currency;
        item.lineNetMinor = line.lineNetMinor;
        item.lineDiscountMinor = line.lineDiscountMinor;
        item.lineTaxableNetMinor = line.lineTaxableNetMinor;
        item.lineVatMinor = line.lineVatMinor;
        item.lineTotalMinor = line.lineTotalMinor;
        return item;
      });

      savedOrder.items = await manager.save(items);

      logger.info({
        requestType: "order-created",
        orderId: savedOrder.id,
        customerId: customer.id,
        totalPayableMinor: savedOrder.totalPayableMinor,
        itemCount: savedOrder.items.length,
      });

      return savedOrder;
    });

    return formatToOrderDto(order);
  }

  async getOrderById(id: string): Promise<OrderDto> {
    return this.loadOrderDto(id);
  }

  async simulatePayment(input: { orderId: string; outcome: PaymentOutcome }): Promise<OrderDto> {
    const { orderId, outcome } = input;

    const result = await AppDataSource.transaction(async (manager) => {
      // Relations must be omitted here: Postgres rejects `SELECT ... FOR UPDATE` against queries
      // that outer-join nullable relations (e.g. appliedCoupon), so the locked read stays scalar
      // and the full DTO (with items) is reloaded via loadOrderDto after the transaction commits.
      const order = await manager.getRepository(Order).findOne({
        where: { id: orderId },
        lock: { mode: "pessimistic_write" },
      });

      if (!order) {
        throw new EntityNotFoundError(`Order ${orderId} not found`);
      }

      if (isPaymentWindowExpired(new Date(), order.paymentExpiresAt)) {
        await orderExpiryService.expireOrderWithinTransaction(manager, order);
        throw new OrderNotPayableError(order.id, order.status, order.paymentStatus);
      }

      if (!isOrderPayable(order.status, order.paymentStatus)) {
        throw new OrderNotPayableError(order.id, order.status, order.paymentStatus);
      }

      const { status, paymentStatus } = getPaymentStatuseBasedOnOutcome(outcome);
      order.status = status;
      order.paymentStatus = paymentStatus;

      await manager.save(order);

      let notificationEnqueued = false;

      if (paymentStatus === PaymentStatus.PAID) {
        const items = await manager.getRepository(OrderItem).find({ where: { orderId: order.id } });
        const orderDto = formatToOrderDto({ ...order, items });

        await emailNotificationService.enqueueOrderConfirmation(manager, {
          order,
          recipientEmail: order.customerEmail,
          payload: orderDto,
        });

        notificationEnqueued = true;
      }

      return { order, notificationEnqueued };
    });

    orderPaymentAttemptsTotal.inc({ outcome });

    logger.info({
      requestType: "order-payment-simulated",
      orderId: result.order.id,
      outcome,
      status: result.order.status,
      paymentStatus: result.order.paymentStatus,
      totalPayableMinor: result.order.totalPayableMinor,
      notificationEnqueued: result.notificationEnqueued,
    });

    return this.loadOrderDto(orderId);
  }

  async requestRefund(input: { orderId: string }): Promise<OrderDto> {
    const { orderId } = input;

    const result = await AppDataSource.transaction(async (manager) => {
      const order = await manager.getRepository(Order).findOne({
        where: { id: orderId },
        lock: { mode: "pessimistic_write" },
      });

      if (!order) {
        throw new EntityNotFoundError(`Order ${orderId} not found`);
      }

      if (!isOrderRefundable(order.status, order.paymentStatus)) {
        throw new OrderNotRefundableError(order.id, order.status, order.paymentStatus);
      }

      const { status, paymentStatus } = getRefundStates();
      order.status = status;
      order.paymentStatus = paymentStatus;
      order.refundedAt = new Date();

      await manager.save(order);

      const items = await manager.getRepository(OrderItem).find({ where: { orderId: order.id } });
      const orderDto = formatToOrderDto({ ...order, items });

      await emailNotificationService.enqueueOrderRefundNotification(manager, {
        order,
        recipientEmail: order.customerEmail,
        payload: orderDto,
      });

      return { order };
    });

    orderRefundsTotal.inc();

    logger.info({
      requestType: "order-refunded",
      orderId: result.order.id,
      customerId: result.order.customerId,
      refundedAmountMinor: result.order.totalPayableMinor,
    });

    return this.loadOrderDto(orderId);
  }

  async listOrders(
    input: ListOrdersInput,
  ): Promise<{ orders: OrderSummaryDto[]; total: number; limit: number; offset: number }> {
    const customer = await customerComplexQueryRepository.findByEmail(input.email);

    if (!customer) {
      throw new EntityNotFoundError(`Customer with email ${input.email} not found`);
    }

    const { orders, total } = await orderComplexQueryRepository.listOrdersByCustomerId({
      customerId: customer.id,
      status: input.status as OrderStatus | undefined,
      paymentStatus: input.paymentStatus as PaymentStatus | undefined,
      limit: input.limit,
      offset: input.offset,
    });

    return {
      orders: orders.map((order) => formatToOrderSummaryDto(order)),
      total,
      limit: input.limit,
      offset: input.offset,
    };
  }

  /**
   * Loads a full order (with items) by id and maps it to the response DTO. Shared by
   * getOrderById and simulatePayment so both return the exact same shape after their own
   * read/write steps.
   */
  private async loadOrderDto(id: string): Promise<OrderDto> {
    const order = await AppDataSource.manager.getRepository(Order).findOne({
      where: { id },
      relations: { items: true },
    });

    if (!order) {
      throw new EntityNotFoundError(`Order ${id} not found`);
    }

    return formatToOrderDto(order);
  }

  /**
   * Resolves customer + cart products + coupon + pricing with no locking and no persistence.
   * Shared by quote and create so they can never disagree on price (see D10 in the design doc).
   */
  private async resolveOrder(
    input: CreateOrderInput,
    manager: EntityManager,
    { lock }: { lock: boolean },
  ): Promise<{ customer: Customer; priced: PricedOrder; products: Product[] }> {
    // Customer lookup and coupon ownership are never locked — neither is mutated in this slice.
    const customer = await customerComplexQueryRepository.findByEmail(input.email, manager);

    if (!customer) {
      throw new EntityNotFoundError(`Customer with email ${input.email} not found`);
    }

    // Unsupported-country customers may still price a cart (/quote); the error only surfaces
    // when they actually attempt to check out (createOrder, i.e. lock: true).
    if (lock) {
      assertSupportedDeliveryCountry(customer.deliveryCountry);
    }

    const productIds = input.items.map((item) => item.productId);

    // Sorted id order avoids deadlocks when two concurrent carts contain the same products in
    // opposite orders; /quote never locks or mutates stock, so it skips the pessimistic lock.
    const products = await manager.getRepository(Product).find({
      where: { id: In(productIds) },
      order: { id: "ASC" },
      ...(lock ? { lock: { mode: "pessimistic_write" as const } } : {}),
    });

    const foundIds = new Set(products.map((product) => product.id));
    const missingIds = productIds.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      throw new EntityNotFoundError(`Product(s) not found: ${missingIds.join(", ")}`);
    }

    const productsById = new Map(products.map((product) => [product.id, product]));

    const lines: PricingLineInput[] = input.items.map((item) => {
      const product = productsById.get(item.productId) as Product;
      const unitPriceNetMinor = priceForCurrency(product, customer.orderCurrency);

      if (unitPriceNetMinor === null) {
        throw new UnprocessableEntityError(
          `Product ${product.id} is not available in ${customer.orderCurrency}`,
        );
      }

      return {
        productId: product.id,
        productName: product.name,
        productCategory: product.category,
        unitPriceNetMinor,
        quantity: item.quantity,
      };
    });

    for (const item of input.items) {
      const product = productsById.get(item.productId) as Product;

      if (item.quantity > product.inStock && !product.allowSellingWhenOutOfStock) {
        throw new ConflictError(
          `Insufficient stock for product ${product.id}: requested ${item.quantity}, available ${Math.max(0, product.inStock)}`,
        );
      }
    }

    // Coupon ownership is never locked or mutated either — coupons are reusable until expired.
    let coupon = null;
    if (input.couponCode) {
      const coupons = await manager
        .getRepository(DiscountCoupon)
        .find({ where: { customer: { id: customer.id } } });
      coupon = resolveCoupon(coupons, input.couponCode, lines);
    }

    const priced = priceOrder({
      currency: customer.orderCurrency,
      deliveryCountry: customer.deliveryCountry,
      lines,
      coupon,
    });

    return { customer, priced, products };
  }
}

export const ordersService = new OrdersService();
