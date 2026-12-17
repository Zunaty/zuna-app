"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { createClient } from "@/lib/supabase/client";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";

export type AuthUserState = {
  email: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthUserState | null>(null);

function hasBrowserSupabaseAuthCookie(): boolean {
  if (typeof document === "undefined") {
    return false;
  }

  return document.cookie.split(";").some((entry) => entry.trim().startsWith("sb-"));
}

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(hasSupabasePublicEnv);

  useEffect(() => {
    if (!hasSupabasePublicEnv) {
      return;
    }

    let isActive = true;
    const supabase = createClient();

    if (hasBrowserSupabaseAuthCookie()) {
      void supabase.auth.getUser().then(({ data: { user } }) => {
        if (!isActive) return;
        setEmail(user?.email ?? null);
        setIsLoading(false);
      });
    } else {
      // No browser Supabase session cookie — avoid an unnecessary network round-trip for guests.
      queueMicrotask(() => {
        if (!isActive) return;
        setEmail(null);
        setIsLoading(false);
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isActive) return;
      setEmail(session?.user.email ?? null);
      setIsLoading(false);
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    if (!hasSupabasePublicEnv) {
      return;
    }

    const supabase = createClient();
    await supabase.auth.signOut();
    setEmail(null);
    router.push("/");
    router.refresh();
  }, [router]);

  const value = useMemo<AuthUserState>(
    () => ({
      email,
      isAuthenticated: email !== null,
      isLoading,
      signOut,
    }),
    [email, isLoading, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthUserState {
  const context = useContext(AuthContext);

  if (!context) {
    return {
      email: null,
      isAuthenticated: false,
      isLoading: false,
      signOut: async () => undefined,
    };
  }

  return context;
}
