"use server";

import { revalidatePath } from "next/cache";

import { BREAKOUT_MODES, type BreakoutMode } from "@/lib/breakout/constants";
import { isBreakoutScoreBetter, type BreakoutBestScore } from "@/lib/breakout/scoring";
import {
  isPromptRunBestBetter,
  isTypeRacerScoreBetter,
  mergePlaygroundCloudScores,
  type PlaygroundCloudScores,
} from "@/lib/playground/merge-scores";
import {
  isValidBreakoutMode,
  isValidTypeRacerMode,
  sanitizeBreakoutScore,
  sanitizePlaygroundCloudScores,
  sanitizePromptRunBest,
  sanitizeTypeRacerScore,
} from "@/lib/playground/validate-scores";
import type { PromptRunBestRun } from "@/lib/prompt-run/storage";
import { createClient } from "@/lib/supabase/server";
import { TYPE_RACER_MODES, type TypeRacerMode } from "@/lib/type-racer/constants";
import type { TypeRacerBestScore } from "@/lib/type-racer/storage";

export type PlaygroundScoreActionState = {
  error?: string;
};

async function requireUserId(): Promise<{ userId: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sign in to sync scores." };
  }

  return { userId: user.id };
}

export async function upsertTypeRacerBestScore(
  mode: TypeRacerMode,
  score: TypeRacerBestScore,
): Promise<PlaygroundScoreActionState> {
  if (!isValidTypeRacerMode(mode)) {
    return { error: "Invalid game mode." };
  }

  const validScore = sanitizeTypeRacerScore(score);
  if (!validScore) {
    return { error: "Invalid score data." };
  }

  const auth = await requireUserId();
  if ("error" in auth) {
    return { error: auth.error };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("type_racer_best_scores")
    .select("wpm, accuracy, achieved_at")
    .eq("user_id", auth.userId)
    .eq("mode", mode)
    .maybeSingle();

  if (existing) {
    const current: TypeRacerBestScore = {
      wpm: existing.wpm,
      accuracy: Number(existing.accuracy),
      savedAt: existing.achieved_at,
    };

    if (!isTypeRacerScoreBetter(validScore, current)) {
      return {};
    }
  }

  const { error } = await supabase.from("type_racer_best_scores").upsert(
    {
      user_id: auth.userId,
      mode,
      wpm: validScore.wpm,
      accuracy: validScore.accuracy,
      achieved_at: validScore.savedAt,
    },
    { onConflict: "user_id,mode" },
  );

  if (error) {
    console.error("[playground] Failed to save Type Racer best score", { userId: auth.userId, code: error.code });
    return { error: "Could not save score. Please try again." };
  }

  revalidatePath("/playground");
  return {};
}

export async function upsertPromptRunBestRun(best: PromptRunBestRun): Promise<PlaygroundScoreActionState> {
  const validBest = sanitizePromptRunBest(best);
  if (!validBest) {
    return { error: "Invalid run data." };
  }

  const auth = await requireUserId();
  if ("error" in auth) {
    return { error: auth.error };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("prompt_run_best_runs")
    .select("total_score, completed_rounds, achieved_at")
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (existing) {
    const current: PromptRunBestRun = {
      totalScore: existing.total_score,
      completedRounds: existing.completed_rounds,
      savedAt: existing.achieved_at,
    };

    if (!isPromptRunBestBetter(validBest, current)) {
      return {};
    }
  }

  const { error } = await supabase.from("prompt_run_best_runs").upsert(
    {
      user_id: auth.userId,
      total_score: validBest.totalScore,
      completed_rounds: validBest.completedRounds,
      achieved_at: validBest.savedAt,
    },
    { onConflict: "user_id" },
  );

  if (error) {
    console.error("[playground] Failed to save Prompt Run best", { userId: auth.userId, code: error.code });
    return { error: "Could not save score. Please try again." };
  }

  revalidatePath("/playground");
  return {};
}

export async function upsertBreakoutBestScore(
  mode: BreakoutMode,
  score: BreakoutBestScore,
): Promise<PlaygroundScoreActionState> {
  if (!isValidBreakoutMode(mode)) {
    return { error: "Invalid game mode." };
  }

  const validScore = sanitizeBreakoutScore(score);
  if (!validScore) {
    return { error: "Invalid score data." };
  }

  const auth = await requireUserId();
  if ("error" in auth) {
    return { error: auth.error };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("breakout_best_scores")
    .select("score, level, achieved_at")
    .eq("user_id", auth.userId)
    .eq("mode", mode)
    .maybeSingle();

  if (existing) {
    const current: BreakoutBestScore = {
      score: existing.score,
      level: existing.level,
      savedAt: existing.achieved_at,
    };

    if (!isBreakoutScoreBetter(validScore, current)) {
      return {};
    }
  }

  const { error } = await supabase.from("breakout_best_scores").upsert(
    {
      user_id: auth.userId,
      mode,
      score: validScore.score,
      level: validScore.level,
      achieved_at: validScore.savedAt,
    },
    { onConflict: "user_id,mode" },
  );

  if (error) {
    console.error("[playground] Failed to save Breakout best score", { userId: auth.userId, code: error.code });
    return { error: "Could not save score. Please try again." };
  }

  revalidatePath("/playground");
  return {};
}

export async function syncPlaygroundScoresFromLocal(
  local: PlaygroundCloudScores,
): Promise<PlaygroundScoreActionState & { scores: PlaygroundCloudScores }> {
  const sanitizedLocal = sanitizePlaygroundCloudScores(local);
  const auth = await requireUserId();
  if ("error" in auth) {
    return { error: auth.error, scores: sanitizedLocal };
  }

  const supabase = await createClient();

  const [typeRacerResult, promptRunResult, breakoutResult] = await Promise.all([
    supabase.from("type_racer_best_scores").select("mode, wpm, accuracy, achieved_at").eq("user_id", auth.userId),
    supabase
      .from("prompt_run_best_runs")
      .select("total_score, completed_rounds, achieved_at")
      .eq("user_id", auth.userId)
      .maybeSingle(),
    supabase.from("breakout_best_scores").select("mode, score, level, achieved_at").eq("user_id", auth.userId),
  ]);

  if (typeRacerResult.error || promptRunResult.error || breakoutResult.error) {
    console.error("[playground] Failed to load cloud scores", {
      userId: auth.userId,
      typeRacerError: typeRacerResult.error?.code,
      promptRunError: promptRunResult.error?.code,
      breakoutError: breakoutResult.error?.code,
    });
    return { error: "Could not sync scores. Please try again.", scores: sanitizedLocal };
  }

  const remote: PlaygroundCloudScores = { typeRacer: {}, promptRun: null, breakout: {} };

  for (const row of typeRacerResult.data ?? []) {
    if (!isValidTypeRacerMode(row.mode)) {
      continue;
    }

    remote.typeRacer[row.mode] = {
      wpm: row.wpm,
      accuracy: Number(row.accuracy),
      savedAt: row.achieved_at,
    };
  }

  if (promptRunResult.data) {
    remote.promptRun = {
      totalScore: promptRunResult.data.total_score,
      completedRounds: promptRunResult.data.completed_rounds,
      savedAt: promptRunResult.data.achieved_at,
    };
  }

  for (const row of breakoutResult.data ?? []) {
    if (!isValidBreakoutMode(row.mode)) {
      continue;
    }

    remote.breakout[row.mode] = {
      score: row.score,
      level: row.level,
      savedAt: row.achieved_at,
    };
  }

  const merged = mergePlaygroundCloudScores(sanitizedLocal, remote);

  for (const mode of TYPE_RACER_MODES) {
    const score = merged.typeRacer[mode];
    if (!score) {
      continue;
    }

    const { error } = await supabase.from("type_racer_best_scores").upsert(
      {
        user_id: auth.userId,
        mode,
        wpm: score.wpm,
        accuracy: score.accuracy,
        achieved_at: score.savedAt,
      },
      { onConflict: "user_id,mode" },
    );

    if (error) {
      console.error("[playground] Failed to sync Type Racer scores", { userId: auth.userId, code: error.code });
      return { error: "Could not sync scores. Please try again.", scores: merged };
    }
  }

  if (merged.promptRun) {
    const { error } = await supabase.from("prompt_run_best_runs").upsert(
      {
        user_id: auth.userId,
        total_score: merged.promptRun.totalScore,
        completed_rounds: merged.promptRun.completedRounds,
        achieved_at: merged.promptRun.savedAt,
      },
      { onConflict: "user_id" },
    );

    if (error) {
      console.error("[playground] Failed to sync Prompt Run best", { userId: auth.userId, code: error.code });
      return { error: "Could not sync scores. Please try again.", scores: merged };
    }
  }

  for (const mode of BREAKOUT_MODES) {
    const score = merged.breakout[mode];
    if (!score) {
      continue;
    }

    const { error } = await supabase.from("breakout_best_scores").upsert(
      {
        user_id: auth.userId,
        mode,
        score: score.score,
        level: score.level,
        achieved_at: score.savedAt,
      },
      { onConflict: "user_id,mode" },
    );

    if (error) {
      console.error("[playground] Failed to sync Breakout scores", { userId: auth.userId, code: error.code });
      return { error: "Could not sync scores. Please try again.", scores: merged };
    }
  }

  revalidatePath("/playground");
  return { scores: merged };
}
