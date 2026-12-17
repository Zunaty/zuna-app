import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

import { UPDATE_PASSWORD_PATH } from "@/lib/auth/auth-redirect";
import { safeRedirect } from "@/lib/auth/safe-redirect";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && ALLOWED_EMAIL_OTP_TYPES.has(value as EmailOtpType);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash")?.trim();
  const rawType = searchParams.get("type");

  if (!tokenHash || !isEmailOtpType(rawType)) {
    redirect("/auth/error?error=invalid_link");
  }

  const next = rawType === "recovery" ? UPDATE_PASSWORD_PATH : safeRedirect(searchParams.get("next"), "/profile");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: rawType, token_hash: tokenHash });

  if (error) {
    console.warn("[auth/confirm] OTP verification failed", { code: error.code });
    redirect("/auth/error?error=verification_failed");
  }

  redirect(next);
}
