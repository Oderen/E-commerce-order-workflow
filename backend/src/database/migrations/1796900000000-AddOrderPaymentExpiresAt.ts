import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddOrderPaymentExpiresAt1796900000000 implements MigrationInterface {
  name = "AddOrderPaymentExpiresAt1796900000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "orders" ADD "paymentExpiresAt" TIMESTAMP WITH TIME ZONE`);

    // Backfill existing rows — created before this column existed — using the same 10-minute TTL
    // that was the de-facto default before this became configurable.
    await queryRunner.query(
      `UPDATE "orders" SET "paymentExpiresAt" = "createdAt" + interval '10 minutes' WHERE "paymentExpiresAt" IS NULL`,
    );

    await queryRunner.query(`ALTER TABLE "orders" ALTER COLUMN "paymentExpiresAt" SET NOT NULL`);

    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "CHK_orders_payment_expires_after_created" CHECK ("paymentExpiresAt" > "createdAt")`,
    );

    // Partial index backing the expiry sweep's "claim next due order" query — only rows that can
    // still transition to expired are indexed, keeping the index small regardless of order volume.
    await queryRunner.query(
      `CREATE INDEX "IDX_orders_payment_expires_at_open" ON "orders" ("paymentExpiresAt") WHERE "status" = 'pending' AND "paymentStatus" IN ('pending', 'failed')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_orders_payment_expires_at_open"`);
    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "CHK_orders_payment_expires_after_created"`,
    );
    await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "paymentExpiresAt"`);
  }
}
