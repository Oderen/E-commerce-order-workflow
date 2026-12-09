import type { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796777450585 implements MigrationInterface {
  name = "InitialSchema1796777450585";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."products_category_enum" AS ENUM('furniture', 'electronics')`,
    );
    await queryRunner.query(
      `CREATE TABLE "products" ("id" character varying NOT NULL, "name" character varying NOT NULL, "shortDescription" character varying NOT NULL, "inStock" integer NOT NULL, "allowSellingWhenOutOfStock" boolean NOT NULL DEFAULT false, "category" "public"."products_category_enum", "priceListGbp_minor" integer, "priceListEur_minor" integer, CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."discount_coupons_category_enum" AS ENUM('furniture', 'electronics')`,
    );
    await queryRunner.query(
      `CREATE TABLE "discount_coupons" ("id" SERIAL NOT NULL, "code" character varying NOT NULL, "expired" boolean NOT NULL DEFAULT false, "discountPercentage" integer NOT NULL, "category" "public"."discount_coupons_category_enum", "customerId" character varying, CONSTRAINT "PK_218b8f58ee055f4780607164e19" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_6309b24c6c4ac8f8c871e69725" ON "discount_coupons"  ("customerId", "code") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."customers_deliverycountry_enum" AS ENUM('GB', 'IE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."customers_ordercurrency_enum" AS ENUM('GBP', 'EUR')`,
    );
    await queryRunner.query(
      `CREATE TABLE "customers" ("id" character varying NOT NULL, "name" character varying NOT NULL, "email" character varying NOT NULL, "deliveryCountry" "public"."customers_deliverycountry_enum" NOT NULL, "orderCurrency" "public"."customers_ordercurrency_enum" NOT NULL, "completedOrdersCount" integer NOT NULL DEFAULT '0', "abandonedOrdersCount" integer NOT NULL DEFAULT '0', CONSTRAINT "UQ_8536b8b85c06969f84f0c098b03" UNIQUE ("email"), CONSTRAINT "PK_133ec679a801fab5e070f73d3ea" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."order_items_productcategory_enum" AS ENUM('furniture', 'electronics')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."order_items_currency_enum" AS ENUM('GBP', 'EUR')`,
    );
    await queryRunner.query(
      `CREATE TABLE "order_items" ("id" uuid NOT NULL, "orderId" uuid NOT NULL, "productId" character varying NOT NULL, "productName" character varying NOT NULL, "productCategory" "public"."order_items_productcategory_enum", "quantity" integer NOT NULL, "unitPriceNetMinor" integer NOT NULL, "currency" "public"."order_items_currency_enum" NOT NULL, "lineNetMinor" integer NOT NULL, "lineDiscountMinor" integer NOT NULL, "lineTaxableNetMinor" integer NOT NULL, "lineVatMinor" integer NOT NULL, "lineTotalMinor" integer NOT NULL, CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5dc4f4cfd0b2c11447acab8352" ON "order_items"  ("orderId", "productId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_deliverycountry_enum" AS ENUM('GB', 'IE')`,
    );
    await queryRunner.query(`CREATE TYPE "public"."orders_currency_enum" AS ENUM('GBP', 'EUR')`);
    await queryRunner.query(
      `CREATE TYPE "public"."orders_status_enum" AS ENUM('pending', 'confirmed', 'cancelled', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_paymentstatus_enum" AS ENUM('pending', 'paid', 'failed', 'expired', 'refunded')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_appliedcouponcategory_enum" AS ENUM('furniture', 'electronics')`,
    );
    await queryRunner.query(
      `CREATE TABLE "orders" ("id" uuid NOT NULL, "customerId" character varying NOT NULL, "customerEmail" character varying NOT NULL, "deliveryCountry" "public"."orders_deliverycountry_enum" NOT NULL, "currency" "public"."orders_currency_enum" NOT NULL, "vatRateBps" integer NOT NULL, "status" "public"."orders_status_enum" NOT NULL DEFAULT 'pending', "paymentStatus" "public"."orders_paymentstatus_enum" NOT NULL DEFAULT 'pending', "subtotalNetMinor" integer NOT NULL, "discountTotalMinor" integer NOT NULL, "taxableNetMinor" integer NOT NULL, "vatTotalMinor" integer NOT NULL, "totalPayableMinor" integer NOT NULL, "appliedCouponId" integer, "appliedCouponCode" character varying, "appliedCouponDiscountPercentage" integer, "appliedCouponCategory" "public"."orders_appliedcouponcategory_enum", "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "discount_coupons" ADD CONSTRAINT "FK_8d35e1bdf3f17a0a8e5ff240d79" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "FK_cdb99c05982d5191ac8465ac010" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "FK_e5de51ca888d8b1f5ac25799dd1" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "FK_8c42086d41bcc8db2e002e3d6b1" FOREIGN KEY ("appliedCouponId") REFERENCES "discount_coupons"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    // --- Hand-added constraints and indexes (design doc §7) ---

    // Case-insensitive email lookups/uniqueness — a plain UNIQUE(email) index is not used by
    // a lower(email) = $1 predicate and would not prevent Alice@x.com + alice@x.com coexisting.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ux_customers_email_lower" ON "customers" (lower("email"))`,
    );

    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "CHK_products_gbp_minor_non_negative" CHECK ("priceListGbp_minor" IS NULL OR "priceListGbp_minor" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "CHK_products_eur_minor_non_negative" CHECK ("priceListEur_minor" IS NULL OR "priceListEur_minor" >= 0)`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_products_category" ON "products" ("category")`);

    await queryRunner.query(
      `ALTER TABLE "discount_coupons" ADD CONSTRAINT "CHK_discount_coupons_discount_percentage_range" CHECK ("discountPercentage" BETWEEN 0 AND 100)`,
    );

    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_subtotal_non_negative" CHECK ("subtotalNetMinor" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_discount_total_non_negative" CHECK ("discountTotalMinor" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_taxable_net_non_negative" CHECK ("taxableNetMinor" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_vat_total_non_negative" CHECK ("vatTotalMinor" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_total_payable_non_negative" CHECK ("totalPayableMinor" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_taxable_equals_subtotal_minus_discount" CHECK ("taxableNetMinor" = "subtotalNetMinor" - "discountTotalMinor")`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_total_payable_equals_taxable_plus_vat" CHECK ("totalPayableMinor" = "taxableNetMinor" + "vatTotalMinor")`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_vat_rate_bps_range" CHECK ("vatRateBps" >= 0 AND "vatRateBps" <= 10000)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_applied_coupon_snapshot_consistency" CHECK (("appliedCouponCode" IS NULL) = ("appliedCouponDiscountPercentage" IS NULL))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_orders_customerId_createdAt" ON "orders" ("customerId", "createdAt" DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_orders_paymentStatus_createdAt" ON "orders" ("paymentStatus", "createdAt")`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_orders_status" ON "orders" ("status")`);

    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "CHK_order_items_quantity_positive" CHECK ("quantity" > 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "CHK_order_items_unit_price_non_negative" CHECK ("unitPriceNetMinor" >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "CHK_order_items_line_net_equals_unit_times_quantity" CHECK ("lineNetMinor" = "unitPriceNetMinor" * "quantity")`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "CHK_order_items_line_total_equals_taxable_plus_vat" CHECK ("lineTotalMinor" = "lineTaxableNetMinor" + "lineVatMinor")`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_order_items_orderId" ON "order_items" ("orderId")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // --- Drop hand-added constraints and indexes first (design doc §7) ---
    await queryRunner.query(`DROP INDEX "public"."IDX_order_items_orderId"`);
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "CHK_order_items_line_total_equals_taxable_plus_vat"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "CHK_order_items_line_net_equals_unit_times_quantity"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "CHK_order_items_unit_price_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "CHK_order_items_quantity_positive"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_orders_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_orders_paymentStatus_createdAt"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_orders_customerId_createdAt"`);
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_applied_coupon_snapshot_consistency"`,
    );
    await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_vat_rate_bps_range"`);
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_total_payable_equals_taxable_plus_vat"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_taxable_equals_subtotal_minus_discount"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_total_payable_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_vat_total_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_taxable_net_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_discount_total_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_subtotal_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "discount_coupons" DROP CONSTRAINT "CHK_discount_coupons_discount_percentage_range"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_products_category"`);
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "CHK_products_eur_minor_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "CHK_products_gbp_minor_non_negative"`,
    );
    await queryRunner.query(`DROP INDEX "public"."ux_customers_email_lower"`);

    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "FK_8c42086d41bcc8db2e002e3d6b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "FK_e5de51ca888d8b1f5ac25799dd1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "FK_cdb99c05982d5191ac8465ac010"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "discount_coupons" DROP CONSTRAINT "FK_8d35e1bdf3f17a0a8e5ff240d79"`,
    );
    await queryRunner.query(`DROP TABLE "orders"`);
    await queryRunner.query(`DROP TYPE "public"."orders_appliedcouponcategory_enum"`);
    await queryRunner.query(`DROP TYPE "public"."orders_paymentstatus_enum"`);
    await queryRunner.query(`DROP TYPE "public"."orders_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."orders_currency_enum"`);
    await queryRunner.query(`DROP TYPE "public"."orders_deliverycountry_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5dc4f4cfd0b2c11447acab8352"`);
    await queryRunner.query(`DROP TABLE "order_items"`);
    await queryRunner.query(`DROP TYPE "public"."order_items_currency_enum"`);
    await queryRunner.query(`DROP TYPE "public"."order_items_productcategory_enum"`);
    await queryRunner.query(`DROP TABLE "customers"`);
    await queryRunner.query(`DROP TYPE "public"."customers_ordercurrency_enum"`);
    await queryRunner.query(`DROP TYPE "public"."customers_deliverycountry_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_6309b24c6c4ac8f8c871e69725"`);
    await queryRunner.query(`DROP TABLE "discount_coupons"`);
    await queryRunner.query(`DROP TYPE "public"."discount_coupons_category_enum"`);
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP TYPE "public"."products_category_enum"`);
  }
}
