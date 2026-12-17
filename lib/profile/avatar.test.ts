import { describe, expect, it } from "vitest";

import { isValidUserAvatarUrl } from "@/lib/profile/avatar";

const BASE_URL = "https://abc123.supabase.co";
const USER_ID = "550e8400-e29b-41d4-a716-446655440000";

describe("isValidUserAvatarUrl", () => {
  it("accepts the caller's own Supabase public avatar URL with cache-busting query", () => {
    expect(
      isValidUserAvatarUrl(
        `${BASE_URL}/storage/v1/object/public/avatars/${USER_ID}/avatar.webp?t=1700000000`,
        USER_ID,
        BASE_URL,
      ),
    ).toBe(true);
  });

  it("rejects other origins, other user folders, non-https, and unexpected filenames", () => {
    expect(isValidUserAvatarUrl(`https://evil.example/${USER_ID}/avatar.png`, USER_ID, BASE_URL)).toBe(false);
    expect(
      isValidUserAvatarUrl(`${BASE_URL}/storage/v1/object/public/avatars/other-user/avatar.png`, USER_ID, BASE_URL),
    ).toBe(false);
    expect(
      isValidUserAvatarUrl(
        `http://abc123.supabase.co/storage/v1/object/public/avatars/${USER_ID}/avatar.png`,
        USER_ID,
        BASE_URL,
      ),
    ).toBe(false);
    expect(
      isValidUserAvatarUrl(`${BASE_URL}/storage/v1/object/public/avatars/${USER_ID}/evil.svg`, USER_ID, BASE_URL),
    ).toBe(false);
    expect(
      isValidUserAvatarUrl(`${BASE_URL}/storage/v1/object/public/avatars/${USER_ID}/avatar.png`, USER_ID, undefined),
    ).toBe(false);
  });
});
