import { Column, Entity, PrimaryColumn } from "typeorm";
import { ProductCategory } from "../../common/types/enums.js";
import { PriceList } from "./price-list.entity.js";

// id is a pre-existing string identifier from seed data, not a generated key.
@Entity({ name: "products" })
export class Product {
  @PrimaryColumn("varchar")
  id!: string;

  @Column("varchar")
  name!: string;

  @Column("varchar")
  shortDescription!: string;

  @Column("integer")
  inStock!: number;

  @Column("boolean", { default: false })
  allowSellingWhenOutOfStock!: boolean;

  @Column({ type: "enum", enum: ProductCategory, nullable: true })
  category!: ProductCategory | null;

  @Column(() => PriceList)
  priceList!: PriceList;
}
