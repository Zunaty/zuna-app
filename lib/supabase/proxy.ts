import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { hasSupabasePublicEnv, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";
import type { Database } from "@/types/supabase";

export type UpdateSessionResult = {
  response: NextResponse;
  user: User | null;
};

export function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-"));
}

export async function updateSession(
  request: NextRequest,
  options: { requireUser?: boolean } = {},
): Promise<UpdateSessionResult> {
  const supabaseResponse = NextResponse.next({
    request,
  });

  if (!hasSupabasePublicEnv) {
    return { response: supabaseResponse, user: null };
  }

  // Anonymous visitors without Supabase cookies have no session to refresh.
  if (!hasSupabaseAuthCookie(request)) {
    return { response: supabaseResponse, user: null };
  }

  const supabase = createServerClient<Database>(supabaseUrl!, supabasePublishableKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        cookiesToSet.forEach(({ name, value, options: cookieOptions }) =>
          supabaseResponse.cookies.set(name, value, cookieOptions),
        );
      },
    },
  });

  if (options.requireUser) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return { response: supabaseResponse, user };
  }

  await supabase.auth.getClaims();

  return { response: supabaseResponse, user: null };
}
