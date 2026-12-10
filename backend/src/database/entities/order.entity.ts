import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";
import {
  DeliveryCountry,
  OrderCurrency,
  OrderStatus,
  PaymentStatus,
  ProductCategory,
} from "../../common/types/enums.js";
import { Customer } from "./customer.entity.js";
import { DiscountCoupon } from "./discount-coupon.entity.js";
import { OrderItem } from "./order-item.entity.js";

// id is app-generated (node:crypto.randomUUID()), not DB-generated — avoids depending on the
// pgcrypto/uuid-ossp extensions that @PrimaryGeneratedColumn("uuid") would require.
@Entity({ name: "orders" })
export class Order {
  @PrimaryColumn("uuid")
  id!: string;

  @ManyToOne(() => Customer, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "customerId" })
  customer!: Customer;

  @Column("varchar")
  customerId!: string;

  // Snapshot — the customer's email may change after the order was placed.
  @Column("varchar")
  customerEmail!: string;

  @Column({ type: "enum", enum: DeliveryCountry })
  deliveryCountry!: DeliveryCountry;

  @Column({ type: "enum", enum: OrderCurrency })
  currency!: OrderCurrency;

  @Column("integer")
  vatRateBps!: number;

  @Column({ type: "enum", enum: OrderStatus, default: OrderStatus.PENDING })
  status!: OrderStatus;

  @Column({ type: "enum", enum: PaymentStatus, default: PaymentStatus.PENDING })
  paymentStatus!: PaymentStatus;

  @Column("integer")
  subtotalNetMinor!: number;

  @Column("integer")
  discountTotalMinor!: number;

  @Column("integer")
  taxableNetMinor!: number;

  @Column("integer")
  vatTotalMinor!: number;

  @Column("integer")
  totalPayableMinor!: number;

  // Traceability only — never authoritative. appliedCouponCode is the "was a coupon applied"
  // discriminator; see appliedCouponCategory's note below.
  @Column("integer", { nullable: true })
  appliedCouponId!: number | null;

  @ManyToOne(() => DiscountCoupon, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "appliedCouponId" })
  appliedCoupon!: DiscountCoupon | null;

  @Column("varchar", { nullable: true })
  appliedCouponCode!: string | null;

  @Column("integer", { nullable: true })
  appliedCouponDiscountPercentage!: number | null;

  // null + non-null appliedCouponCode = whole-order coupon. Do not branch on this column alone
  // to decide "was a coupon applied" — branch on appliedCouponCode.
  @Column({ type: "enum", enum: ProductCategory, nullable: true })
  appliedCouponCategory!: ProductCategory | null;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: ["insert"], eager: false })
  items!: OrderItem[];

  // Computed in the service from the app clock at creation time (createdAt-equivalent + TTL),
  // not a DB default — keeps the TTL configurable without depending on Postgres's clock/interval
  // arithmetic matching the app's.
  @Column({ type: "timestamptz" })
  paymentExpiresAt!: Date;

  @Column({ type: "timestamptz", nullable: true })
  refundedAt!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
