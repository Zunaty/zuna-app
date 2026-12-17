"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isValidUserAvatarUrl } from "@/lib/profile/avatar";
import { normalizeDisplayName, validateDisplayName } from "@/lib/profile/display-name";
import { supabaseUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type ProfileActionState = {
  error?: string;
  success?: string;
};

export async function updateDisplayName(
  _previousState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const rawDisplayName = formData.get("displayName");

  if (typeof rawDisplayName !== "string") {
    return { error: "Display name is required." };
  }

  const validationError = validateDisplayName(rawDisplayName);
  if (validationError) {
    return { error: validationError };
  }

  const displayName = normalizeDisplayName(rawDisplayName);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to update your profile." };
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    display_name: displayName,
  });

  if (profileError) {
    console.error("[profile] Failed to update profile display name", { userId: user.id, code: profileError.code });
    return { error: "Could not update display name. Please try again." };
  }

  const { error: authError } = await supabase.auth.updateUser({
    data: { display_name: displayName },
  });

  if (authError) {
    console.error("[profile] Failed to update auth metadata display name", { userId: user.id, code: authError.code });
    return { error: "Could not update display name. Please try again." };
  }

  revalidatePath("/profile");
  return { success: "Display name updated." };
}

export async function updateAvatarUrl(avatarUrl: string | null): Promise<ProfileActionState> {
  if (avatarUrl !== null && typeof avatarUrl !== "string") {
    return { error: "Invalid avatar URL." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to update your avatar." };
  }

  if (avatarUrl !== null && !isValidUserAvatarUrl(avatarUrl, user.id, supabaseUrl)) {
    return { error: "Invalid avatar image location." };
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    avatar_url: avatarUrl,
  });

  if (profileError) {
    console.error("[profile] Failed to update avatar URL", { userId: user.id, code: profileError.code });
    return { error: "Could not update avatar. Please try again." };
  }

  revalidatePath("/profile");
  return { success: avatarUrl ? "Avatar updated." : "Avatar removed." };
}

export async function deleteAccount(): Promise<ProfileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to delete your account." };
  }

  const { error } = await supabase.rpc("delete_own_account");

  if (error) {
    console.error("[profile] Failed to delete account", { userId: user.id, code: error.code });
    return { error: "Could not delete account. Please try again." };
  }

  await supabase.auth.signOut();
  redirect("/");
}
