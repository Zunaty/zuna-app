import { type NextRequest, NextResponse } from "next/server";

import { safeRedirect } from "@/lib/auth/safe-redirect";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { updateSession } from "@/lib/supabase/proxy";

function redirectToLoginWithCookies(request: NextRequest, response: NextResponse, nextPath: string) {
  const url = request.nextUrl.clone();
  url.pathname = "/auth/login";
  url.search = "";
  url.searchParams.set("next", safeRedirect(nextPath, "/profile"));

  const redirectResponse = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/auth/callback") {
    return NextResponse.next({ request });
  }

  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const callbackUrl = new URL("/auth/callback", request.nextUrl.origin);
    callbackUrl.searchParams.set("code", code);
    callbackUrl.searchParams.set("next", safeRedirect(pathname, "/profile"));
    return NextResponse.redirect(callbackUrl);
  }

  const isProfileRoute = pathname === "/profile" || pathname.startsWith("/profile/");
  const { response, user } = await updateSession(request, { requireUser: isProfileRoute });

  if (!isProfileRoute || !hasSupabasePublicEnv) {
    return response;
  }

  if (!user) {
    return redirectToLoginWithCookies(request, response, pathname);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
