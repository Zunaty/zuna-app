"use client";

import { useAuthContext, type AuthUserState } from "@/components/auth/auth-provider";

export function useAuthUser(): AuthUserState {
  return useAuthContext();
}
