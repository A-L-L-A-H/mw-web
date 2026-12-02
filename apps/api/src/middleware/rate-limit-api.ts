interface Bucket {
  count: number;
  resetAt: number;
}

export function createApiRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, Bucket>();
  return (key: string, now: number): { allowed: boolean; retryAfter: number } => {
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfter: 0 };
    }
    if (bucket.count >= limit) {
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
    }
    bucket.count += 1;
    return { allowed: true, retryAfter: 0 };
  };
}
