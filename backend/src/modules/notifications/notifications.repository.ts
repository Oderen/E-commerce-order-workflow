import type { EntityManager } from "typeorm";

export class EmailNotificationComplexQueryRepository {
  /**
   * Claims (via FOR UPDATE SKIP LOCKED) the id of the next pending email notification whose
   * next-attempt time has arrived, locking it within the caller's own transaction so the
   * claim-and-record steps that follow can safely load and mutate it next. Returns null once no
   * due notification remains. Raw SQL: SKIP LOCKED isn't cleanly expressible via TypeORM's
   * `.find()`/query builder lock API.
   */
  async claimNextPendingEmailId(manager: EntityManager): Promise<string | null> {
    const rows: { id: string }[] = await manager.query(
      `SELECT id FROM email_notifications
       WHERE status = 'pending'::email_notifications_status_enum
         AND "nextAttemptAt" <= now()
       ORDER BY "nextAttemptAt" ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
    );

    return rows[0]?.id ?? null;
  }
}

export const emailNotificationComplexQueryRepository =
  new EmailNotificationComplexQueryRepository();
