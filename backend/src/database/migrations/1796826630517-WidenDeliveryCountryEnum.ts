import type { MigrationInterface, QueryRunner } from "typeorm";

export class WidenDeliveryCountryEnum1796826630517 implements MigrationInterface {
  name = "WidenDeliveryCountryEnum1796826630517";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."customers_deliverycountry_enum" RENAME TO "customers_deliverycountry_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."customers_deliverycountry_enum" AS ENUM('GB', 'IE', 'FR', 'DE', 'US')`,
    );
    await queryRunner.query(
      `ALTER TABLE "customers" ALTER COLUMN "deliveryCountry" TYPE "public"."customers_deliverycountry_enum" USING "deliveryCountry"::"text"::"public"."customers_deliverycountry_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."customers_deliverycountry_enum_old"`);

    // Widened too even though no order can ever be created with an unsupported country — keeps
    // future `migration:generate` runs from reporting a phantom diff against this entity's type.
    await queryRunner.query(
      `ALTER TYPE "public"."orders_deliverycountry_enum" RENAME TO "orders_deliverycountry_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_deliverycountry_enum" AS ENUM('GB', 'IE', 'FR', 'DE', 'US')`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "deliveryCountry" TYPE "public"."orders_deliverycountry_enum" USING "deliveryCountry"::"text"::"public"."orders_deliverycountry_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."orders_deliverycountry_enum_old"`);
  }

  // Will fail if any row holds FR/DE/US at revert time (expected — operator must remove those rows
  // first; this is standard TypeORM enum-migration behavior).
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."orders_deliverycountry_enum" RENAME TO "orders_deliverycountry_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_deliverycountry_enum" AS ENUM('GB', 'IE')`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "deliveryCountry" TYPE "public"."orders_deliverycountry_enum" USING "deliveryCountry"::"text"::"public"."orders_deliverycountry_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."orders_deliverycountry_enum_old"`);

    await queryRunner.query(
      `ALTER TYPE "public"."customers_deliverycountry_enum" RENAME TO "customers_deliverycountry_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."customers_deliverycountry_enum" AS ENUM('GB', 'IE')`,
    );
    await queryRunner.query(
      `ALTER TABLE "customers" ALTER COLUMN "deliveryCountry" TYPE "public"."customers_deliverycountry_enum" USING "deliveryCountry"::"text"::"public"."customers_deliverycountry_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."customers_deliverycountry_enum_old"`);
  }
}
