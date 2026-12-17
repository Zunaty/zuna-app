import { NextResponse } from "next/server";

import { safeRedirect } from "@/lib/auth/safe-redirect";
import { createClient } from "@/lib/supabase/server";

function getRedirectOrigin(request: Request): string {
  const { origin } = new URL(request.url);

  if (process.env.NODE_ENV === "development") {
    return origin;
  }

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return origin;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const origin = getRedirectOrigin(request);
  const next = safeRedirect(searchParams.get("next"), "/profile");

  if (error) {
    console.warn("[auth/callback] OAuth provider returned an error", { error });
    return NextResponse.redirect(`${origin}/auth/error?error=oauth_error`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/error?error=missing_code`);
  }

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.warn("[auth/callback] Code exchange failed", { code: exchangeError.code });
    return NextResponse.redirect(`${origin}/auth/error?error=exchange_failed`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
