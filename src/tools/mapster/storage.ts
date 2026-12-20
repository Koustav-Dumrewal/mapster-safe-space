import type { GameMode, StoredProgress } from "./types";

export const STORAGE_KEY = "ss:mapster:v1";

export function defaultProgress(): StoredProgress {
  return {
    version: 1,
    seenGlobalIds: [],
    seenNationalIds: [],
    totalRoundsPlayed: 0,
    totalPointsEarned: 0,
    bestStreak: 0,
    currentStreak: 0,
    perfectRounds: 0,
  };
}

export function loadProgress(): StoredProgress {
  if (typeof window === "undefined") return defaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    if (parsed.version !== 1) return defaultProgress();

    return {
      version: 1,
      seenGlobalIds: Array.isArray(parsed.seenGlobalIds)
        ? parsed.seenGlobalIds.filter((x): x is string => typeof x === "string")
        : [],
      seenNationalIds: Array.isArray(parsed.seenNationalIds)
        ? parsed.seenNationalIds.filter((x): x is string => typeof x === "string")
        : [],
      totalRoundsPlayed:
        typeof parsed.totalRoundsPlayed === "number"
          ? parsed.totalRoundsPlayed
          : 0,
      totalPointsEarned:
        typeof parsed.totalPointsEarned === "number"
          ? parsed.totalPointsEarned
          : 0,
      bestStreak:
        typeof parsed.bestStreak === "number" ? parsed.bestStreak : 0,
      currentStreak:
        typeof parsed.currentStreak === "number" ? parsed.currentStreak : 0,
      perfectRounds:
        typeof parsed.perfectRounds === "number" ? parsed.perfectRounds : 0,
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: StoredProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or privacy-mode errors safely.
  }
}

export function markPlaceSeen(
  progress: StoredProgress,
  mode: GameMode,
  placeId: string
): StoredProgress {
  if (mode === "global") {
    if (progress.seenGlobalIds.includes(placeId)) return progress;
    return {
      ...progress,
      seenGlobalIds: [...progress.seenGlobalIds, placeId],
    };
  }
  if (progress.seenNationalIds.includes(placeId)) return progress;
  return {
    ...progress,
    seenNationalIds: [...progress.seenNationalIds, placeId],
  };
}

export function resetModeSeen(
  progress: StoredProgress,
  mode: GameMode
): StoredProgress {
  if (mode === "global") {
    return { ...progress, seenGlobalIds: [] };
  }
  return { ...progress, seenNationalIds: [] };
}
