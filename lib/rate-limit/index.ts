import { createHash } from "node:crypto";

import { createAdminClient } from "@/lib/supabase/admin";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAt: number;
};

type MemoryBucket = {
  count: number;
  resetAt: number;
};

const MAX_IN_MEMORY_BUCKETS = 2_000;
const memoryBuckets = new Map<string, MemoryBucket>();

/**
 * Extracts a client IP address, preferring platform-managed headers over the
 * generic `x-forwarded-for` chain when available.
 */
export function getClientIp(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) {
    return cfIp;
  }

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

export function hashRateLimitIdentifier(identifier: string, fallbackSalt: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? fallbackSalt;
  return createHash("sha256").update(`${salt}:${identifier}`).digest("hex").slice(0, 32);
}

function pruneExpiredBuckets(now: number): void {
  for (const [key, bucket] of memoryBuckets) {
    if (now >= bucket.resetAt) {
      memoryBuckets.delete(key);
    }
  }
}

export function checkInMemoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || now >= existing.resetAt) {
    if (memoryBuckets.size >= MAX_IN_MEMORY_BUCKETS) {
      pruneExpiredBuckets(now);
      if (memoryBuckets.size >= MAX_IN_MEMORY_BUCKETS) {
        const oldestKey = memoryBuckets.keys().next().value;
        if (oldestKey !== undefined) {
          memoryBuckets.delete(oldestKey);
        }
      }
    }

    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), limit, resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, limit, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    limit,
    resetAt: existing.resetAt,
  };
}

export function canUseSupabaseRateLimit(): boolean {
  return createAdminClient() !== null;
}

export async function checkSupabaseRateLimit(
  bucketKey: string,
  scope: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const client = createAdminClient();
  if (!client) {
    throw new Error("Supabase admin client is not configured.");
  }

  const { data, error } = await client.rpc("consume_rate_limit", {
    p_bucket_key: bucketKey,
    p_scope: scope,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    throw error;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    throw new Error("Invalid rate limit response.");
  }

  const { allowed, remaining, limit_val, reset_at } = row as {
    allowed: boolean;
    remaining: number;
    limit_val: number;
    reset_at: string;
  };

  return {
    allowed,
    remaining,
    limit: limit_val,
    resetAt: new Date(reset_at).getTime(),
  };
}

export async function checkRateLimit(params: {
  key: string;
  scope: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { key, scope, limit, windowSeconds } = params;

  if (canUseSupabaseRateLimit()) {
    try {
      return await checkSupabaseRateLimit(key, scope, limit, windowSeconds);
    } catch (error) {
      console.error(`[rate-limit:${scope}] Supabase rate limit failed; using in-memory fallback`, error);
    }
  }

  return checkInMemoryRateLimit(`${scope}:${key}`, limit, windowSeconds * 1000);
}

export function buildRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.allowed ? result.remaining : 0),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}

export function resetInMemoryRateLimits(): void {
  memoryBuckets.clear();
}
