import {
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_BUCKET,
  AVATAR_MAX_BYTES,
  AVATAR_MIME_TO_EXT,
  type AvatarMimeType,
} from "@/lib/profile/constants";

export function getAvatarStoragePath(userId: string, mimeType: AvatarMimeType): string {
  return `${userId}/avatar.${AVATAR_MIME_TO_EXT[mimeType]}`;
}

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_ALLOWED_MIME_TYPES.includes(file.type as AvatarMimeType)) {
    return "Use a JPEG, PNG, WebP, or GIF image.";
  }

  if (file.size > AVATAR_MAX_BYTES) {
    return "Image must be 2 MB or smaller.";
  }

  return null;
}

export function isAvatarMimeType(value: string): value is AvatarMimeType {
  return AVATAR_ALLOWED_MIME_TYPES.includes(value as AvatarMimeType);
}

/**
 * Verifies that an avatar URL points strictly to this user's folder inside
 * the configured Supabase public `avatars` storage bucket.
 */
export function isValidUserAvatarUrl(url: string, userId: string, baseSupabaseUrl: string | undefined): boolean {
  if (!baseSupabaseUrl || !userId || url.length > 512) {
    return false;
  }

  try {
    const expectedOrigin = new URL(baseSupabaseUrl).origin;
    const parsed = new URL(url);

    if (parsed.protocol !== "https:" || parsed.origin !== expectedOrigin) {
      return false;
    }

    const expectedPrefix = `/storage/v1/object/public/${AVATAR_BUCKET}/${userId}/`;
    if (!parsed.pathname.startsWith(expectedPrefix)) {
      return false;
    }

    const fileName = parsed.pathname.slice(expectedPrefix.length);
    return /^avatar\.(jpg|png|webp|gif)$/.test(fileName);
  } catch {
    return false;
  }
}
