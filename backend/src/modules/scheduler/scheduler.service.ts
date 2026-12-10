import { logger } from "../../common/config/logger.js";

export interface JobDefinition {
  name: string;
  intervalMs: number;
  runOnStart?: boolean;
  handler: () => Promise<void>;
}

interface RegisteredJob extends JobDefinition {
  timer?: NodeJS.Timeout;
  running: boolean;
}

/**
 * Domain-free interval-job scheduler. Register jobs with registerJob() before calling start();
 * registering after start() does not retroactively schedule the job.
 */
export class Scheduler {
  private readonly jobs = new Map<string, RegisteredJob>();

  registerJob(definition: JobDefinition): void {
    this.jobs.set(definition.name, { ...definition, running: false });
  }

  /**
   * Starts every registered job. Each job runs on its own unref'd interval timer so it never
   * keeps the process alive on its own (graceful shutdown still works without an explicit stop()
   * call, though stop() should still be called to clear timers).
   */
  start(): void {
    for (const job of this.jobs.values()) {
      if (job.runOnStart) {
        void this.processJob(job);
      }

      job.timer = setInterval(() => void this.processJob(job), job.intervalMs);
      job.timer.unref();

      logger.info({
        requestType: "scheduler-job-started",
        job: job.name,
        intervalMs: job.intervalMs,
      });
    }
  }

  stop(): void {
    for (const job of this.jobs.values()) {
      if (job.timer) {
        clearInterval(job.timer);
        job.timer = undefined;
      }
    }
  }

  private async processJob(job: RegisteredJob): Promise<void> {
    if (job.running) {
      logger.warn({ requestType: "scheduler-job-overlap", job: job.name });
      return;
    }

    job.running = true;

    try {
      await job.handler();
    } catch (err) {
      // The handler is expected to catch and record its own errors; this is a last-resort guard so
      // a rejection here can never escape into an unhandledRejection (which would crash the
      // process — see server.ts's unhandledRejection handler).
      logger.error({
        requestType: "scheduler-job-error",
        job: job.name,
        error: err instanceof Error ? (err.stack ?? err.message) : String(err),
      });
    } finally {
      job.running = false;
    }
  }
}

export const scheduler = new Scheduler();
