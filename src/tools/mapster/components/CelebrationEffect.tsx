"use client";

import React from "react";
import styles from "../Mapster.module.css";

export type CelebrationKind = "streak" | "perfect" | null;

type Props = {
  kind: CelebrationKind;
  streakCount?: number;
  reducedMotion?: boolean;
};

const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 3.6 + 2) % 98}%`,
  delay: `${(i % 7) * 0.06}s`,
  duration: `${1.5 + (i % 5) * 0.28}s`,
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

export function CelebrationEffect({
  kind,
  streakCount = 3,
  reducedMotion = false,
}: Props) {
  if (!kind) return null;

  return (
    <div
      className={styles.celebrationOverlay}
      aria-live="polite"
      aria-atomic="true"
    >
      {!reducedMotion && (
        <div className={styles.particleField} aria-hidden="true">
          {PARTICLES.map((p) => (
            <span
              key={`${kind}-${p.id}`}
              className={styles.particle}
              style={{
                left: p.left,
                backgroundColor: p.color,
                animationDelay: p.delay,
                animationDuration: p.duration,
                transform: `rotate(${p.rotate})`,
              }}
            />
          ))}
        </div>
      )}

      <div
        className={`${styles.celebrationBanner} ${
          kind === "perfect" ? styles.bannerPerfect : styles.bannerStreak
        }`}
      >
        {kind === "perfect" ? (
          <>
            <span aria-hidden="true" className={styles.bannerEmoji}>
              🏆
            </span>
            <div>
              <strong>100 / 100 — Perfect Round!</strong>
              <span>Every flag clue and trivia question mastered.</span>
            </div>
          </>
        ) : (
          <>
            <span aria-hidden="true" className={styles.bannerEmoji}>
              ✨
            </span>
            <div>
              <strong>{streakCount} in a row!</strong>
              <span>Great geography streak — keep going.</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
