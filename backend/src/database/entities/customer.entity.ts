import { Column, Entity, OneToMany, PrimaryColumn } from "typeorm";
import { DeliveryCountry, OrderCurrency } from "../../common/types/enums.js";
import { DiscountCoupon } from "./discount-coupon.entity.js";

// id is a pre-existing string identifier from seed data, not a generated key.
@Entity({ name: "customers" })
export class Customer {
  @PrimaryColumn("varchar")
  id!: string;

  @Column("varchar")
  name!: string;

  @Column("varchar", { unique: true })
  email!: string;

  @Column({ type: "enum", enum: DeliveryCountry })
  deliveryCountry!: DeliveryCountry;

  @Column({ type: "enum", enum: OrderCurrency })
  orderCurrency!: OrderCurrency;

  @Column("integer", { default: 0 })
  completedOrdersCount!: number;

  @Column("integer", { default: 0 })
  abandonedOrdersCount!: number;

  @OneToMany(() => DiscountCoupon, (coupon) => coupon.customer, { cascade: true })
  discountCoupons!: DiscountCoupon[];
}
