import type { Context } from 'hono';

interface BucketEntry {
  timestamps: number[];
}

export class SlidingWindowLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, BucketEntry>();
  private lastPruneAt = Date.now();

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  private prune(now: number): void {
    if (now - this.lastPruneAt < this.windowMs) {
      return;
    }
    this.lastPruneAt = now;
    const cutoff = now - this.windowMs;
    for (const [key, entry] of this.buckets.entries()) {
      entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);
      if (entry.timestamps.length === 0) {
        this.buckets.delete(key);
      }
    }
  }

  private activeTimestamps(key: string, now: number): number[] {
    const cutoff = now - this.windowMs;
    const existing = this.buckets.get(key);
    if (!existing) {
      return [];
    }
    const filtered = existing.timestamps.filter((ts) => ts > cutoff);
    existing.timestamps = filtered;
    return filtered;
  }

  isBlocked(key: string, now: number = Date.now()): boolean {
    this.prune(now);
    return this.activeTimestamps(key, now).length >= this.maxRequests;
  }

  record(key: string, now: number = Date.now()): void {
    this.prune(now);
    const list = this.activeTimestamps(key, now);
    list.push(now);
    this.buckets.set(key, { timestamps: list });
  }

  consume(key: string, now: number = Date.now()): boolean {
    if (this.isBlocked(key, now)) {
      return false;
    }
    this.record(key, now);
    return true;
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export function getClientIp(c: Context): string {
  const realIp = c.req.header('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }
  const forwarded = c.req.header('x-forwarded-for');
  if (forwarded) {
    const firstHop = forwarded.split(',')[0]?.trim();
    if (firstHop) {
      return firstHop;
    }
  }
  return '127.0.0.1';
}

export interface AuthRateLimiters {
  readonly loginIp: SlidingWindowLimiter;
  readonly loginIdentifierFail: SlidingWindowLimiter;
  readonly registerIp: SlidingWindowLimiter;
  readonly refreshIp: SlidingWindowLimiter;
}

export function createAuthRateLimiters(): AuthRateLimiters {
  const fifteenMinutes = 15 * 60 * 1000;
  const oneHour = 60 * 60 * 1000;
  return {
    loginIp: new SlidingWindowLimiter(10, fifteenMinutes),
    loginIdentifierFail: new SlidingWindowLimiter(5, fifteenMinutes),
    registerIp: new SlidingWindowLimiter(5, oneHour),
    refreshIp: new SlidingWindowLimiter(30, fifteenMinutes),
  };
}
