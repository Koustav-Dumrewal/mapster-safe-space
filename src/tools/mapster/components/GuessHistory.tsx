"use client";

import React from "react";
import type { GuessResult } from "../types";
import { formatDistance } from "../geo";
import { MAX_GUESSES } from "../model";
import styles from "../Mapster.module.css";

type Props = {
  guesses: GuessResult[];
};

export function GuessHistory({ guesses }: Props) {
  const emptyRows = Math.max(0, MAX_GUESSES - guesses.length);

  return (
    <div className={styles.guessList} aria-label="Your guesses">
      {guesses.map((g, idx) => (
        <div
          key={`${g.placeId}-${idx}`}
          className={`${styles.guessRow} ${
            g.isCorrect ? styles.guessRowCorrect : ""
          }`}
        >
          <span className={styles.guessName}>{g.name}</span>
          <span className={styles.guessDistance}>
            {formatDistance(g.distanceKm)}
          </span>
          <span
            className={styles.guessArrow}
            aria-label={
              g.isCorrect
                ? "Exact match"
                : `Target is to the ${g.direction}`
            }
          >
            {g.directionArrow}
          </span>
          <span className={styles.guessProximity}>
            <span className={styles.proximityTrack} aria-hidden="true">
              <span
                className={styles.proximityFill}
                style={{ width: `${g.proximity}%` }}
              />
            </span>
            <span className={styles.proximityText}>{g.proximity}%</span>
          </span>
        </div>
      ))}

      {Array.from({ length: emptyRows }).map((_, idx) => (
        <div key={`empty-${idx}`} className={styles.guessRowEmpty} aria-hidden="true">
          <span className={styles.emptySlot} />
          <span className={styles.emptySlot} />
          <span className={styles.emptySlotSmall} />
          <span className={styles.emptySlotSmall} />
        </div>
      ))}
    </div>
  );
}
