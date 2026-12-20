import type { DirectionCode } from "./types";

const EARTH_RADIUS_KM = 6371;

export const DIRECTION_ARROWS: Record<DirectionCode, string> = {
  N: "↑",
  NE: "↗",
  E: "→",
  SE: "↘",
  S: "↓",
  SW: "↙",
  W: "←",
  NW: "↖",
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c);
}

export function bearingDirection(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): DirectionCode {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);

  const deg = (toDeg(Math.atan2(y, x)) + 360) % 360;
  const dirs: DirectionCode[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(deg / 45) % 8;
  return dirs[index];
}

export function computeProximity(distanceKm: number, maxDistanceKm: number): number {
  if (distanceKm <= 0) return 100;
  const raw = Math.round((1 - distanceKm / maxDistanceKm) * 100);
  return Math.max(0, Math.min(99, raw));
}

export function formatDistance(km: number): string {
  return `${km.toLocaleString("en-IN")} km`;
}

/** Deterministic PRNG (Mulberry32) so rounds remain stable once started */
export function createSeededRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickRandomDistractors<T>(
  pool: T[],
  exclude: (item: T) => boolean,
  count: number,
  rng: () => number
): T[] {
  const candidates = shuffleWithRng(pool.filter((item) => !exclude(item)), rng);
  return candidates.slice(0, count);
}

/**
 * Picks up to `count` unique distractor strings (case-insensitive deduplication)
 * so two MCQ options can never display the same value twice.
 */
export function pickUniqueValues<T>(
  pool: T[],
  getValue: (item: T) => string | undefined,
  correctValue: string,
  count: number,
  rng: () => number
): string[] {
  const seen = new Set<string>([correctValue.trim().toLowerCase()]);
  const result: string[] = [];
  for (const item of shuffleWithRng(pool, rng)) {
    const raw = getValue(item);
    if (!raw) continue;
    const key = raw.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(raw);
    if (result.length >= count) break;
  }
  return result;
}
