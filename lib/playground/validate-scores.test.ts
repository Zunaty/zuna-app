import { describe, expect, it } from "vitest";

import {
  sanitizeBreakoutScore,
  sanitizePlaygroundCloudScores,
  sanitizePromptRunBest,
  sanitizeTypeRacerScore,
} from "@/lib/playground/validate-scores";

const VALID_DATE = "2026-08-01T12:00:00.000Z";

describe("playground score validators", () => {
  it("accepts valid scores and rejects out-of-bounds or malformed inputs", () => {
    expect(sanitizeTypeRacerScore({ wpm: 112, accuracy: 98.46, savedAt: VALID_DATE })).toEqual({
      wpm: 112,
      accuracy: 98.5,
      savedAt: VALID_DATE,
    });
    expect(sanitizeTypeRacerScore({ wpm: -1, accuracy: 99, savedAt: VALID_DATE })).toBeNull();
    expect(sanitizeTypeRacerScore({ wpm: 9999, accuracy: 99, savedAt: VALID_DATE })).toBeNull();
    expect(sanitizeTypeRacerScore({ wpm: 80, accuracy: 105, savedAt: VALID_DATE })).toBeNull();
    expect(sanitizeTypeRacerScore({ wpm: 80, accuracy: 99, savedAt: "not-a-date" })).toBeNull();

    expect(sanitizePromptRunBest({ totalScore: 4200, completedRounds: 5, savedAt: VALID_DATE })).toEqual({
      totalScore: 4200,
      completedRounds: 5,
      savedAt: VALID_DATE,
    });
    expect(sanitizePromptRunBest({ totalScore: -10, completedRounds: 5, savedAt: VALID_DATE })).toBeNull();

    expect(sanitizeBreakoutScore({ score: 15000, level: 4, savedAt: VALID_DATE })).toEqual({
      score: 15000,
      level: 4,
      savedAt: VALID_DATE,
    });
    expect(sanitizeBreakoutScore({ score: 15000, level: -1, savedAt: VALID_DATE })).toBeNull();
  });

  it("drops invalid keys and bad entries when sanitizing cloud payloads", () => {
    const sanitized = sanitizePlaygroundCloudScores({
      typeRacer: {
        "words-30": { wpm: 95, accuracy: 97, savedAt: VALID_DATE },
        "bogus-mode": { wpm: 95, accuracy: 97, savedAt: VALID_DATE },
        sentence: { wpm: Number.NaN, accuracy: 97, savedAt: VALID_DATE },
      },
      promptRun: { totalScore: 999999999, completedRounds: 5, savedAt: VALID_DATE },
      breakout: {
        classic: { score: 8500, level: 3, savedAt: VALID_DATE },
      },
    });

    expect(Object.keys(sanitized.typeRacer)).toEqual(["words-30"]);
    expect(sanitized.promptRun).toBeNull();
    expect(Object.keys(sanitized.breakout)).toEqual(["classic"]);
  });
});
