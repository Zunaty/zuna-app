import {
  checkInMemoryRateLimit,
  checkRateLimit,
  hashRateLimitIdentifier,
  resetInMemoryRateLimits,
  type RateLimitResult,
} from "@/lib/rate-limit";
import { PROMPT_RUN_GENERATION_SCOPE } from "@/lib/prompt-run/rate-limit-supabase";

const DAY_SECONDS = 24 * 60 * 60;
const DAY_MS = DAY_SECONDS * 1000;

export type { RateLimitResult };

export function hashGuestRateLimitIp(ip: string): string {
  return hashRateLimitIdentifier(ip, "zuna-prompt-run");
}

export function buildGenerationRateLimitKey(userId: string | null | undefined, ip: string): string {
  if (userId) {
    return userId;
  }
  return `guest:${hashGuestRateLimitIp(ip)}`;
}

export function checkInMemoryGenerationRateLimit(key: string, limit: number): RateLimitResult {
  return checkInMemoryRateLimit(`${PROMPT_RUN_GENERATION_SCOPE}:${key}`, limit, DAY_MS);
}

export async function checkGenerationRateLimit(key: string, limit: number): Promise<RateLimitResult> {
  return checkRateLimit({
    key,
    scope: PROMPT_RUN_GENERATION_SCOPE,
    limit,
    windowSeconds: DAY_SECONDS,
  });
}

export function resetGenerationRateLimits(): void {
  resetInMemoryRateLimits();
}
