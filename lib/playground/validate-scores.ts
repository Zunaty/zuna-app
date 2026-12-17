import { BREAKOUT_MODES, type BreakoutMode } from "@/lib/breakout/constants";
import type { BreakoutBestScore } from "@/lib/breakout/scoring";
import type { PlaygroundCloudScores } from "@/lib/playground/merge-scores";
import type { PromptRunBestRun } from "@/lib/prompt-run/storage";
import { TYPE_RACER_MODES, type TypeRacerMode } from "@/lib/type-racer/constants";
import type { TypeRacerBestScore } from "@/lib/type-racer/storage";

const MAX_WPM = 500;
const MAX_SCORE = 10_000_000;
const MAX_LEVEL = 500;
const MAX_ROUNDS = 1_000;

export function isValidTypeRacerMode(value: unknown): value is TypeRacerMode {
  return typeof value === "string" && (TYPE_RACER_MODES as readonly string[]).includes(value);
}

export function isValidBreakoutMode(value: unknown): value is BreakoutMode {
  return typeof value === "string" && (BREAKOUT_MODES as readonly string[]).includes(value);
}

function normalizeIsoTimestamp(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 64) {
    return null;
  }

  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return new Date(parsed).toISOString();
}

export function sanitizeTypeRacerScore(input: unknown): TypeRacerBestScore | null {
  if (!input || typeof input !== "object") {
    return null;
  }

  const candidate = input as Record<string, unknown>;
  const { wpm, accuracy, savedAt } = candidate;

  if (typeof wpm !== "number" || !Number.isInteger(wpm) || wpm < 0 || wpm > MAX_WPM) {
    return null;
  }

  if (typeof accuracy !== "number" || !Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
    return null;
  }

  const normalizedSavedAt = normalizeIsoTimestamp(savedAt);
  if (!normalizedSavedAt) {
    return null;
  }

  return {
    wpm,
    accuracy: Math.round(accuracy * 10) / 10,
    savedAt: normalizedSavedAt,
  };
}

export function sanitizePromptRunBest(input: unknown): PromptRunBestRun | null {
  if (!input || typeof input !== "object") {
    return null;
  }

  const candidate = input as Record<string, unknown>;
  const { totalScore, completedRounds, savedAt } = candidate;

  if (typeof totalScore !== "number" || !Number.isInteger(totalScore) || totalScore < 0 || totalScore > MAX_SCORE) {
    return null;
  }

  if (
    typeof completedRounds !== "number" ||
    !Number.isInteger(completedRounds) ||
    completedRounds < 0 ||
    completedRounds > MAX_ROUNDS
  ) {
    return null;
  }

  const normalizedSavedAt = normalizeIsoTimestamp(savedAt);
  if (!normalizedSavedAt) {
    return null;
  }

  return {
    totalScore,
    completedRounds,
    savedAt: normalizedSavedAt,
  };
}

export function sanitizeBreakoutScore(input: unknown): BreakoutBestScore | null {
  if (!input || typeof input !== "object") {
    return null;
  }

  const candidate = input as Record<string, unknown>;
  const { score, level, savedAt } = candidate;

  if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
    return null;
  }

  if (typeof level !== "number" || !Number.isInteger(level) || level < 0 || level > MAX_LEVEL) {
    return null;
  }

  const normalizedSavedAt = normalizeIsoTimestamp(savedAt);
  if (!normalizedSavedAt) {
    return null;
  }

  return {
    score,
    level,
    savedAt: normalizedSavedAt,
  };
}

export function sanitizePlaygroundCloudScores(input: unknown): PlaygroundCloudScores {
  const sanitized: PlaygroundCloudScores = {
    typeRacer: {},
    promptRun: null,
    breakout: {},
  };

  if (!input || typeof input !== "object") {
    return sanitized;
  }

  const candidate = input as Record<string, unknown>;

  if (candidate.typeRacer && typeof candidate.typeRacer === "object") {
    for (const mode of TYPE_RACER_MODES) {
      const score = sanitizeTypeRacerScore((candidate.typeRacer as Record<string, unknown>)[mode]);
      if (score) {
        sanitized.typeRacer[mode] = score;
      }
    }
  }

  if (candidate.promptRun) {
    sanitized.promptRun = sanitizePromptRunBest(candidate.promptRun);
  }

  if (candidate.breakout && typeof candidate.breakout === "object") {
    for (const mode of BREAKOUT_MODES) {
      const score = sanitizeBreakoutScore((candidate.breakout as Record<string, unknown>)[mode]);
      if (score) {
        sanitized.breakout[mode] = score;
      }
    }
  }

  return sanitized;
}
