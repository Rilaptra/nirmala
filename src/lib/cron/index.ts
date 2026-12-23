// ─── Scheduled Tasks (Bun.cron) ───────────────────────────────────────
export interface ScheduledJob {
  stop: () => void;
}

export function scheduleJob(
  expression: string,
  handler: () => void | Promise<void>,
): ScheduledJob {
  const handle = Bun.cron(expression, handler);
  return {
    stop: () => {
      handle.stop();
    },
  };
}
