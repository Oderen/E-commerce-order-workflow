import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { OrderCurrency, ProductCategory } from "../../common/types/enums.js";
import { Order } from "./order.entity.js";
import { Product } from "./product.entity.js";

// id is app-generated (node:crypto.randomUUID()), not DB-generated.
@Entity({ name: "order_items" })
@Index(["order", "product"], { unique: true })
export class OrderItem {
  @PrimaryColumn("uuid")
  id!: string;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "orderId" })
  order!: Order;

  @Column("uuid")
  orderId!: string;

  // FK kept for reporting; display uses the snapshot columns below.
  @ManyToOne(() => Product, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "productId" })
  product!: Product;

  @Column("varchar")
  productId!: string;

  // Snapshot
  @Column("varchar")
  productName!: string;

  // Snapshot — needed to explain why a category coupon did/didn't hit this line.
  @Column({ type: "enum", enum: ProductCategory, nullable: true })
  productCategory!: ProductCategory | null;

  @Column("integer")
  quantity!: number;

  // Snapshot of the price at order time.
  @Column("integer")
  unitPriceNetMinor!: number;

  // Snapshot, denormalised from the order deliberately — the line is self-describing.
  @Column({ type: "enum", enum: OrderCurrency })
  currency!: OrderCurrency;

  @Column("integer")
  lineNetMinor!: number;

  @Column("integer")
  lineDiscountMinor!: number;

  @Column("integer")
  lineTaxableNetMinor!: number;

  @Column("integer")
  lineVatMinor!: number;

  @Column("integer")
  lineTotalMinor!: number;
}
