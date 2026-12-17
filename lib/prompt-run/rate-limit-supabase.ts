import { canUseSupabaseRateLimit, checkSupabaseRateLimit, type RateLimitResult } from "@/lib/rate-limit";

export const PROMPT_RUN_GENERATION_SCOPE = "prompt_run_generation";
const DAY_SECONDS = 24 * 60 * 60;

export { canUseSupabaseRateLimit };

export async function checkSupabaseGenerationRateLimit(
  bucketKey: string,
  limit: number,
  scope: string = PROMPT_RUN_GENERATION_SCOPE,
): Promise<RateLimitResult> {
  return checkSupabaseRateLimit(bucketKey, scope, limit, DAY_SECONDS);
}
