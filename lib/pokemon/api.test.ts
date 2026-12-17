import { describe, expect, it } from "vitest";

import { sanitizePokemonIdentifier } from "@/lib/pokemon/api";

describe("sanitizePokemonIdentifier", () => {
  it("normalizes valid Pokémon IDs and hyphenated names", () => {
    expect(sanitizePokemonIdentifier("25")).toBe("25");
    expect(sanitizePokemonIdentifier("  Pikachu ")).toBe("pikachu");
    expect(sanitizePokemonIdentifier("Mr-Mime")).toBe("mr-mime");
  });

  it("rejects path traversal, query injection, empty strings, and overly long inputs", () => {
    expect(sanitizePokemonIdentifier("../ability/1")).toBeNull();
    expect(sanitizePokemonIdentifier("pikachu?limit=100")).toBeNull();
    expect(sanitizePokemonIdentifier("pikachu/encounters")).toBeNull();
    expect(sanitizePokemonIdentifier("")).toBeNull();
    expect(sanitizePokemonIdentifier("a".repeat(51))).toBeNull();
  });
});
