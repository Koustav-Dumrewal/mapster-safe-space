"use client";

import React from "react";
import styles from "../Mapster.module.css";

export type CelebrationKind = "streak" | "grand_streak" | "perfect" | null;

type Props = {
  kind: CelebrationKind;
  streakCount?: number;
  reducedMotion?: boolean;
};

const STREAK_WORDS: Record<number, string> = {
  3: "NICE!",
  4: "GREAT!",
  5: "BRILLIANT!",
  6: "AMAZING!",
  7: "SUPERB!",
  8: "FANTASTIC!",
  9: "LEGENDARY!",
  10: "UNSTOPPABLE!",
};

export function getStreakWord(count: number): string {
  if (count >= 10) return STREAK_WORDS[10];
  return STREAK_WORDS[count] ?? "NICE!";
}

const STANDARD_PARTICLES = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  left: `${(i * 3.4 + 2) % 98}%`,
  delay: `${(i % 7) * 0.05}s`,
  duration: `${1.45 + (i % 5) * 0.25}s`,
  color:
    i % 4 === 0
      ? "#315c48"
      : i % 4 === 1
      ? "#8ebb91"
      : i % 4 === 2
      ? "#d9a441"
      : "#4c89a0",
  rotate: `${(i * 47) % 360}deg`,
}));

const GRAND_PARTICLES = Array.from({ length: 64 }, (_, i) => ({
  id: i,
  left: `${(i * 1.55 + 1) % 99}%`,
  delay: `${(i % 10) * 0.045}s`,
  duration: `${1.9 + (i % 6) * 0.28}s`,
  size: i % 3 === 0 ? "13px" : i % 3 === 1 ? "10px" : "8px",
  color:
    i % 5 === 0
      ? "#e0a938"
      : i % 5 === 1
      ? "#315c48"
      : i % 5 === 2
      ? "#f6d776"
      : i % 5 === 3
      ? "#8ebb91"
      : "#4c89a0",
  rotate: `${(i * 53) % 360}deg`,
}));

export function CelebrationEffect({
  kind,
  streakCount = 3,
  reducedMotion = false,
}: Props) {
  if (!kind) return null;

  const isGrand = kind === "grand_streak";
  const isPerfect = kind === "perfect";
  const particles = isGrand || isPerfect ? GRAND_PARTICLES : STANDARD_PARTICLES;
  const word = getStreakWord(streakCount);

  return (
    <div
      className={`${styles.celebrationOverlay} ${
        isGrand ? styles.celebrationGrand : ""
      }`}
      aria-live="polite"
      aria-atomic="true"
    >
      {!reducedMotion && (
        <div className={styles.particleField} aria-hidden="true">
          {isGrand && <div className={styles.grandGlowBackdrop} />}
          {particles.map((p) => (
            <span
              key={`${kind}-${streakCount}-${p.id}`}
              className={`${styles.particle} ${
                isGrand ? styles.particleGrand : ""
              }`}
              style={{
                left: p.left,
                backgroundColor: p.color,
                animationDelay: p.delay,
                animationDuration: p.duration,
                transform: `rotate(${p.rotate})`,
                width: "size" in p ? String(p.size) : undefined,
                height: "size" in p ? String(p.size) : undefined,
              }}
            />
          ))}
        </div>
      )}

      <div
        className={`${styles.celebrationBanner} ${
          isGrand
            ? styles.bannerGrandStreak
            : isPerfect
            ? styles.bannerPerfect
            : styles.bannerStreak
        }`}
      >
        {isPerfect ? (
          <>
            <span aria-hidden="true" className={styles.bannerEmoji}>
              🏆
            </span>
            <div>
              <strong>100 / 100 — PERFECT!</strong>
              <span>Every flag clue and trivia fact mastered.</span>
            </div>
          </>
        ) : isGrand ? (
          <>
            <span aria-hidden="true" className={styles.bannerEmoji}>
              👑
            </span>
            <div>
              <strong>
                {streakCount} IN A ROW · {word}
              </strong>
              <span>An extraordinary geography run!</span>
            </div>
            <span aria-hidden="true" className={styles.bannerEmoji}>
              ✨
            </span>
          </>
        ) : (
          <>
            <span aria-hidden="true" className={styles.bannerEmoji}>
              ✨
            </span>
            <div>
              <strong>
                {streakCount} in a row — {word}
              </strong>
              <span>Keep the momentum going!</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
