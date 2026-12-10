import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";
import { EmailNotificationStatus, EmailNotificationType } from "../../common/types/enums.js";
import { Order } from "./order.entity.js";

// id is app-generated (node:crypto.randomUUID()), not DB-generated — avoids depending on the
// pgcrypto/uuid-ossp extensions that @PrimaryGeneratedColumn("uuid") would require.
@Entity({ name: "email_notifications" })
@Index(["orderId", "type"], { unique: true })
export class EmailNotification {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ type: "enum", enum: EmailNotificationType })
  type!: EmailNotificationType;

  @ManyToOne(() => Order, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "orderId" })
  order!: Order;

  @Column("uuid")
  orderId!: string;

  // Snapshot — same rationale as Order.customerEmail: the customer's email may change later.
  @Column("varchar")
  recipientEmail!: string;

  // Frozen OrderDto snapshot at the time the order was confirmed, so the rendered email never
  // drifts from what the customer actually paid for.
  @Column("jsonb")
  payload!: unknown;

  @Column({ type: "enum", enum: EmailNotificationStatus, default: EmailNotificationStatus.PENDING })
  status!: EmailNotificationStatus;

  @Column("integer", { default: 0 })
  attemptCount!: number;

  @Column({ type: "timestamptz" })
  nextAttemptAt!: Date;

  @Column({ type: "timestamptz", nullable: true })
  lastAttemptAt!: Date | null;

  @Column("text", { nullable: true })
  lastError!: string | null;

  @Column({ type: "timestamptz", nullable: true })
  sentAt!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
