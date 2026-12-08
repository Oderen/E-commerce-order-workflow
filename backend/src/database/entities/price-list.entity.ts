import { Column } from "typeorm";

// Embedded on Product via @Column(() => PriceList) — prices never exist independently of a product.
export class PriceList {
  @Column("integer", { name: "gbp_minor", nullable: true })
  gbpMinor!: number | null;

  @Column("integer", { name: "eur_minor", nullable: true })
  eurMinor!: number | null;
}
