"use server";

import { revalidatePath } from "next/cache";

import type { PokemonCollectionEntry } from "@/lib/pokemon/collection";
import { hasAnyCollectionFlag } from "@/lib/pokemon/collection";
import { createClient } from "@/lib/supabase/server";

const MAX_POKEMON_ID = 100_000;
const MAX_FAVORITES_SYNC_BATCH = 200;
const POKEMON_SLUG_PATTERN = /^[a-z0-9-]+$/;

export type PokemonCollectionActionState = {
  error?: string;
};

export type PokemonCollectionUpdate = {
  isFavorite?: boolean;
  caughtInGame?: boolean;
  hasCard?: boolean;
};

function normalizePokemonSlug(raw: unknown): string | null {
  if (typeof raw !== "string") {
    return null;
  }

  const slug = raw.trim().toLowerCase().replace(/\s+/g, "-");
  if (!slug || slug.length > 60 || !POKEMON_SLUG_PATTERN.test(slug)) {
    return null;
  }

  return slug;
}

function isValidPokemonId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= MAX_POKEMON_ID;
}

export async function updatePokemonCollection(
  pokemonId: number,
  pokemonSlug: string,
  updates: PokemonCollectionUpdate,
): Promise<PokemonCollectionActionState & { entry: PokemonCollectionEntry | null }> {
  if (!isValidPokemonId(pokemonId)) {
    return { error: "Invalid Pokémon.", entry: null };
  }

  const normalizedSlug = normalizePokemonSlug(pokemonSlug);
  if (!normalizedSlug) {
    return { error: "Invalid Pokémon.", entry: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sign in to save your collection.", entry: null };
  }

  const { data: existing } = await supabase
    .from("pokemon_collection")
    .select("is_favorite, caught_in_game, has_card")
    .eq("user_id", user.id)
    .eq("pokemon_id", pokemonId)
    .maybeSingle();

  const nextEntry: PokemonCollectionEntry = {
    pokemonId,
    pokemonSlug: normalizedSlug,
    isFavorite: typeof updates.isFavorite === "boolean" ? updates.isFavorite : (existing?.is_favorite ?? false),
    caughtInGame:
      typeof updates.caughtInGame === "boolean" ? updates.caughtInGame : (existing?.caught_in_game ?? false),
    hasCard: typeof updates.hasCard === "boolean" ? updates.hasCard : (existing?.has_card ?? false),
  };

  if (!hasAnyCollectionFlag(nextEntry)) {
    const { error } = await supabase
      .from("pokemon_collection")
      .delete()
      .eq("user_id", user.id)
      .eq("pokemon_id", pokemonId);

    if (error) {
      console.error("[pokemon] Failed to delete collection entry", { userId: user.id, code: error.code });
      return { error: "Could not update your collection. Please try again.", entry: null };
    }

    revalidatePath("/explore/pokemon");
    revalidatePath(`/explore/pokemon/${pokemonId}`);
    return { entry: null };
  }

  const { error } = await supabase.from("pokemon_collection").upsert(
    {
      user_id: user.id,
      pokemon_id: pokemonId,
      pokemon_slug: normalizedSlug,
      is_favorite: nextEntry.isFavorite,
      caught_in_game: nextEntry.caughtInGame,
      has_card: nextEntry.hasCard,
    },
    { onConflict: "user_id,pokemon_id" },
  );

  if (error) {
    console.error("[pokemon] Failed to save collection entry", { userId: user.id, code: error.code });
    return { error: "Could not update your collection. Please try again.", entry: null };
  }

  revalidatePath("/explore/pokemon");
  revalidatePath(`/explore/pokemon/${pokemonId}`);
  return { entry: nextEntry };
}

export async function syncLocalFavoritesToAccount(
  favorites: Array<{ id: number; name: string }>,
): Promise<PokemonCollectionActionState> {
  if (!Array.isArray(favorites) || favorites.length === 0) {
    return {};
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {};
  }

  const deduplicated = new Map<number, string>();
  for (const favorite of favorites.slice(0, MAX_FAVORITES_SYNC_BATCH)) {
    if (!favorite || typeof favorite !== "object") {
      continue;
    }

    if (!isValidPokemonId(favorite.id)) {
      continue;
    }

    const slug = normalizePokemonSlug(favorite.name);
    if (!slug) {
      continue;
    }

    deduplicated.set(favorite.id, slug);
  }

  if (deduplicated.size === 0) {
    return {};
  }

  const pokemonIds = Array.from(deduplicated.keys());
  const { data: existingRows, error: fetchError } = await supabase
    .from("pokemon_collection")
    .select("pokemon_id, caught_in_game, has_card")
    .eq("user_id", user.id)
    .in("pokemon_id", pokemonIds);

  if (fetchError) {
    console.error("[pokemon] Failed to fetch existing collection rows", { userId: user.id, code: fetchError.code });
    return { error: "Could not sync favorites. Please try again." };
  }

  const existingById = new Map((existingRows ?? []).map((row) => [row.pokemon_id, row]));

  const rows = pokemonIds.map((pokemonId) => {
    const existing = existingById.get(pokemonId);
    return {
      user_id: user.id,
      pokemon_id: pokemonId,
      pokemon_slug: deduplicated.get(pokemonId)!,
      is_favorite: true,
      caught_in_game: existing?.caught_in_game ?? false,
      has_card: existing?.has_card ?? false,
    };
  });

  const { error } = await supabase.from("pokemon_collection").upsert(rows, {
    onConflict: "user_id,pokemon_id",
  });

  if (error) {
    console.error("[pokemon] Failed to sync favorites", { userId: user.id, code: error.code });
    return { error: "Could not sync favorites. Please try again." };
  }

  revalidatePath("/explore/pokemon");
  return {};
}
