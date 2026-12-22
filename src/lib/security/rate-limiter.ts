export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

interface BucketEntry {
  timestamps: number[];
}

const MAX_BUCKET_ENTRIES = 10000;
const globalBuckets = new Map<string, BucketEntry>();

export function resetRateLimiter(): void {
  globalBuckets.clear();
}

/**
 * Edge-compatible sliding-window IP rate limiter.
 * Bounded map capacity prevents unbounded memory growth under IP-spoofed floods.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): RateLimitResult {
  if (process.env.DISABLE_RATE_LIMIT === "true") {
    return { allowed: true, limit, remaining: limit, retryAfterSec: 0 };
  }

  if (globalBuckets.size >= MAX_BUCKET_ENTRIES && !globalBuckets.has(key)) {
    const oldestKey = globalBuckets.keys().next().value;
    if (oldestKey) globalBuckets.delete(oldestKey);
  }

  const cutoff = now - windowMs;
  const entry = globalBuckets.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= limit) {
    const oldestRelevant = entry.timestamps[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldestRelevant + windowMs - now) / 1000)
    );
    globalBuckets.set(key, entry);
    return {
      allowed: false,
      limit,
      remaining: 0,
      retryAfterSec,
    };
  }

  entry.timestamps.push(now);
  globalBuckets.set(key, entry);
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - entry.timestamps.length),
    retryAfterSec: 0,
  };
}
