// A small in-memory rate limiter: each IP may send RATE_LIMIT_MAX messages per hour.
//
// Limitation: the counters live in this server process's memory. They reset when the
// server restarts, and on serverless hosting each instance keeps its own counters.
// That is fine for a demo; a production app would keep them in a shared store such as Redis.

import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "./config";

interface Counter {
  count: number; // messages sent in the current window
  resetAt: number; // when the window ends (milliseconds since 1970)
}

const counters = new Map<string, Counter>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number; // messages left in this window
  retryAfterSeconds: number; // how long until the window resets
}

/** Counts one message for this IP and says whether it is allowed. */
export function checkRateLimit(ip: string, now: number = Date.now()): RateLimitResult {
  // Keep the map from growing forever: now and then, forget windows that have ended.
  if (counters.size > 5000) {
    for (const [key, counter] of counters) {
      if (counter.resetAt <= now) counters.delete(key);
    }
  }

  let counter = counters.get(ip);
  if (!counter || counter.resetAt <= now) {
    // First message from this IP, or its previous window ended: start a new window.
    counter = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
    counters.set(ip, counter);
  }

  const retryAfterSeconds = Math.ceil((counter.resetAt - now) / 1000);
  if (counter.count >= RATE_LIMIT_MAX) {
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  counter.count += 1;
  return { allowed: true, remaining: RATE_LIMIT_MAX - counter.count, retryAfterSeconds };
}

/** Best guess at the caller's IP. Hosts such as Vercel put it in x-forwarded-for. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
