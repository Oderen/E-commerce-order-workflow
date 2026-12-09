import "reflect-metadata";

import { logger } from "../../common/config/logger.js";
import { AppDataSource } from "../data-source.js";
import { Customer } from "../entities/customer.entity.js";
import { DiscountCoupon } from "../entities/discount-coupon.entity.js";
import { Product } from "../entities/product.entity.js";
import { coupons, customers, products } from "./seed-data.js";

// Orders are never seeded — see the design doc's seed data plan: orders are a runtime/order-flow
// concern, not fixture data, and seeding them would risk disagreeing with the pricing engine.

const RESET_FLAG = "--reset";

async function assertMigrationsHaveRun(): Promise<void> {
  const pending = await AppDataSource.showMigrations();

  if (pending) {
    throw new Error(
      "There are pending migrations. Run `npm run migration:run` before seeding — the seed " +
        "script writes rows into tables that only exist after the InitialSchema migration has run.",
    );
  }
}

async function seed(reset: boolean): Promise<void> {
  await AppDataSource.transaction(async (manager) => {
    if (reset) {
      await manager.query('TRUNCATE "order_items", "orders" RESTART IDENTITY CASCADE');

      for (const product of products) {
        await manager.getRepository(Product).update(product.id, { inStock: product.inStock });
      }
    }

    const customerRows = customers.map((customer) =>
      manager.getRepository(Customer).create({
        id: customer.id,
        name: customer.name,
        email: customer.email,
        deliveryCountry: customer.deliveryCountry,
        orderCurrency: customer.orderCurrency,
      }),
    );
    await manager.getRepository(Customer).upsert(customerRows, ["id"]);

    const productRows = products.map((product) =>
      manager.getRepository(Product).create({
        id: product.id,
        name: product.name,
        shortDescription: product.shortDescription,
        inStock: product.inStock,
        allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
        category: product.category,
        priceList: {
          gbpMinor: product.priceList.gbpMinor,
          eurMinor: product.priceList.eurMinor,
        },
      }),
    );
    await manager.getRepository(Product).upsert(productRows, ["id"]);

    const couponRows = coupons.map((coupon) =>
      manager.getRepository(DiscountCoupon).create({
        customer: { id: coupon.customerId } as Customer,
        code: coupon.code,
        expired: coupon.expired,
        discountPercentage: coupon.discountPercentage,
        category: coupon.category,
      }),
    );
    await manager.getRepository(DiscountCoupon).upsert(couponRows, ["customer", "code"]);

    logger.info({
      requestType: "seed-summary",
      customers: customerRows.length,
      products: productRows.length,
      coupons: couponRows.length,
      reset,
    });
  });
}

async function main(): Promise<void> {
  const reset = process.argv.includes(RESET_FLAG);

  await AppDataSource.initialize();

  try {
    await assertMigrationsHaveRun();
    await seed(reset);
    logger.info("seed completed successfully");
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((err) => {
  logger.error({
    requestType: "seed-error",
    error: err instanceof Error ? err.stack : String(err),
  });
  process.exit(1);
});
