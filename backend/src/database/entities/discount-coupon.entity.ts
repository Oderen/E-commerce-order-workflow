import { Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { ProductCategory } from "../../common/types/enums.js";
import { Customer } from "./customer.entity.js";

// Coupon codes aren't globally unique in the spec, only unique per customer, so the PK is a
// generated surrogate id and uniqueness is enforced on (customer, code).
@Entity({ name: "discount_coupons" })
@Index(["customer", "code"], { unique: true })
export class DiscountCoupon {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column("varchar")
  code!: string;

  @Column("boolean", { default: false })
  expired!: boolean;

  @Column("integer")
  discountPercentage!: number;

  @Column({ type: "enum", enum: ProductCategory, nullable: true })
  category!: ProductCategory | null;

  @ManyToOne(() => Customer, (customer) => customer.discountCoupons, { onDelete: "CASCADE" })
  customer!: Customer;
}
