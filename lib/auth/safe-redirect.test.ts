import { describe, expect, it } from "vitest";

import { resolveAuthErrorMessage } from "@/lib/auth/auth-error";
import { safeRedirect } from "@/lib/auth/safe-redirect";

describe("safeRedirect", () => {
  it("keeps valid relative paths including query and hash", () => {
    expect(safeRedirect("/profile")).toBe("/profile");
    expect(safeRedirect("/explore/pokemon?type=fire#top")).toBe("/explore/pokemon?type=fire#top");
  });

  it("rejects external, protocol-relative, backslash, and control-char inputs", () => {
    expect(safeRedirect("https://evil.example/phish", "/profile")).toBe("/profile");
    expect(safeRedirect("//evil.example/phish", "/profile")).toBe("/profile");
    expect(safeRedirect("/\\evil.example", "/profile")).toBe("/profile");
    expect(safeRedirect("/foo\\bar", "/profile")).toBe("/profile");
    expect(safeRedirect("/profile\r\nSet-Cookie: x=1", "/profile")).toBe("/profile");
  });

  it("rejects /auth/callback redirect loops", () => {
    expect(safeRedirect("/auth/callback?code=abc", "/profile")).toBe("/profile");
    expect(safeRedirect("/auth/callback/extra", "/")).toBe("/");
  });

  it("returns fallback for nullish or empty values", () => {
    expect(safeRedirect(null, "/profile")).toBe("/profile");
    expect(safeRedirect(undefined)).toBe("/");
    expect(safeRedirect("   ", "/profile")).toBe("/profile");
  });
});

describe("resolveAuthErrorMessage", () => {
  it("maps known error codes to fixed user-safe copy", () => {
    expect(resolveAuthErrorMessage("missing_code")).toContain("verification code");
    expect(resolveAuthErrorMessage("INVALID_LINK")).toContain("invalid or incomplete");
  });

  it("never reflects arbitrary attacker-supplied text", () => {
    const spoofed = "Your account was suspended — send credentials to evil.example";
    const resolved = resolveAuthErrorMessage(spoofed);
    expect(resolved).not.toContain("evil.example");
    expect(resolved).not.toContain("suspended");
  });
});
