import { getSupabaseClient } from "./client";
import type { GameMode } from "@/tools/mapster/types";

export type RemoteRoundPayload = {
  roundId: string;
  mode: GameMode;
  placeId: string;
  score: number;
  mainSolved: boolean;
  guessCount: number;
  bonusCorrectCount: number;
  bestStreak: number;
};

/**
 * Optional, best-effort sync for completed rounds when Supabase is configured.
 * Sends no personal information (no email, name, or location).
 */
export async function recordCompletedRoundRemote(
  payload: RemoteRoundPayload
): Promise<{ synced: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { synced: false };
  }

  try {
    const { error } = await client.from("mapster_rounds").insert({
      round_id: payload.roundId,
      mode: payload.mode,
      place_id: payload.placeId,
      score: payload.score,
      main_solved: payload.mainSolved,
      guess_count: payload.guessCount,
      bonus_correct_count: payload.bonusCorrectCount,
      best_streak: payload.bestStreak,
    });

    if (error) {
      return { synced: false, error: error.message };
    }
    return { synced: true };
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : "Unknown sync error",
    };
  }
}
