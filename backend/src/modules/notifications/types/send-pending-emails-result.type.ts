export interface SendPendingEmailsResult {
  sentCount: number;
  retryScheduledCount: number;
  deadLetteredCount: number;
  errorCount: number;
}
