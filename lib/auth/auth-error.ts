const AUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_error: "Authentication could not be completed. Please try signing in again.",
  missing_code: "Your sign-in link is missing a verification code. Please request a new one.",
  exchange_failed: "Your sign-in session could not be verified. Please try signing in again.",
  invalid_link: "This confirmation link is invalid or incomplete. Please request a new one.",
  verification_failed: "This confirmation link has expired or has already been used. Please request a new one.",
};

const DEFAULT_AUTH_ERROR_MESSAGE = "Something went wrong during authentication. Please try again.";

export type AuthErrorCode = keyof typeof AUTH_ERROR_MESSAGES;

/**
 * Resolves a query-string error code to a fixed, user-safe message so arbitrary
 * URL parameters are never reflected verbatim into the UI.
 */
export function resolveAuthErrorMessage(code: string | undefined): string {
  if (!code) {
    return DEFAULT_AUTH_ERROR_MESSAGE;
  }

  const normalized = code.trim().toLowerCase();
  return AUTH_ERROR_MESSAGES[normalized] ?? DEFAULT_AUTH_ERROR_MESSAGE;
}
