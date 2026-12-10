import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailNotifications1796910000000 implements MigrationInterface {
  name = "AddEmailNotifications1796910000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."email_notifications_type_enum" AS ENUM('order_confirmation')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."email_notifications_status_enum" AS ENUM('pending', 'sent', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "email_notifications" ("id" uuid NOT NULL, "type" "public"."email_notifications_type_enum" NOT NULL, "orderId" uuid NOT NULL, "recipientEmail" character varying NOT NULL, "payload" jsonb NOT NULL, "status" "public"."email_notifications_status_enum" NOT NULL DEFAULT 'pending', "attemptCount" integer NOT NULL DEFAULT 0, "nextAttemptAt" TIMESTAMP WITH TIME ZONE NOT NULL, "lastAttemptAt" TIMESTAMP WITH TIME ZONE, "lastError" text, "sentAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_email_notifications_id" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `ALTER TABLE "email_notifications" ADD CONSTRAINT "FK_email_notifications_orderId" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );

    // Idempotency: at most one confirmation notification per order.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_email_notifications_orderId_type" ON "email_notifications" ("orderId", "type")`,
    );

    // Partial index backing the "claim next pending email" query — only rows that can still be
    // sent are indexed, keeping the index small regardless of volume.
    await queryRunner.query(
      `CREATE INDEX "IDX_email_notifications_next_attempt_at_pending" ON "email_notifications" ("nextAttemptAt") WHERE "status" = 'pending'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_email_notifications_next_attempt_at_pending"`,
    );
    await queryRunner.query(`DROP INDEX "public"."UQ_email_notifications_orderId_type"`);
    await queryRunner.query(
      `ALTER TABLE "email_notifications" DROP CONSTRAINT "FK_email_notifications_orderId"`,
    );
    await queryRunner.query(`DROP TABLE "email_notifications"`);
    await queryRunner.query(`DROP TYPE "public"."email_notifications_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."email_notifications_type_enum"`);
  }
}
