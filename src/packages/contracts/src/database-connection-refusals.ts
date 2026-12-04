/** PGCF's admission refusals answer 53300 with these fixed texts; PostgreSQL's own limits never match. */
const PGCF_ADMISSION_REFUSAL =
  /^(?:connection rate limit exceeded|database connection rate limit exceeded|connection admission unavailable|too many connections)(?: \(pgcf: [a-z_]+\))?$/u;

/**
 * A connection refusal that clears by itself before any SQL runs: a database going to sleep or
 * waking, or PGCF's admission limiter. Every other 53300 (the role's, the database's or the
 * cluster's connection limit) is final and must fail on the first attempt.
 */
export function isRetryableConnectionRefusal(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (typeof message === "string" && message.includes("WebSocket send() after close")) return true;
  if (code === "57P03" || code === "08006") return true;
  return code === "53300" && typeof message === "string" && PGCF_ADMISSION_REFUSAL.test(message);
}
