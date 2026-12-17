const DEFAULT_FALLBACK = "/";
const DUMMY_ORIGIN = "https://safe-redirect.invalid";
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;

/**
 * Normalises a user-supplied `next` redirect into a safe same-origin path.
 * Rejects protocol-relative URLs, backslashes, control characters, and
 * auth callback loops.
 */
export function safeRedirect(next: string | null | undefined, fallback: string = DEFAULT_FALLBACK): string {
  if (typeof next !== "string") return fallback;

  const trimmed = next.trim();
  if (trimmed.length === 0) return fallback;
  if (CONTROL_CHAR_PATTERN.test(trimmed)) return fallback;
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.includes("\\")) return fallback;

  try {
    const parsed = new URL(trimmed, DUMMY_ORIGIN);
    if (parsed.origin !== DUMMY_ORIGIN) {
      return fallback;
    }

    if (parsed.pathname === "/auth/callback" || parsed.pathname.startsWith("/auth/callback/")) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
