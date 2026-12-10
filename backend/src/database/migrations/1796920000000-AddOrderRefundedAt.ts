import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddOrderRefundedAt1796920000000 implements MigrationInterface {
  name = "AddOrderRefundedAt1796920000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "orders" ADD "refundedAt" TIMESTAMP WITH TIME ZONE`);

    await queryRunner.query(
      `ALTER TYPE "public"."email_notifications_type_enum" ADD VALUE 'order_refund'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Postgres cannot drop a single enum value without rebuilding the type (rename old type,
    // cast every dependent column, drop old type). Not worth the ceremony for this assessment
    // DB — leaving 'order_refund' in the enum on rollback is a no-op/acceptable trade-off here.
    await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "refundedAt"`);
  }
}
