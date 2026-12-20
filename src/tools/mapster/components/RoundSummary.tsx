"use client";

import React from "react";
import { ArrowRight, CheckCircle2, XCircle, Trophy } from "lucide-react";
import type { ActiveRound } from "../types";
import {
  MAIN_PUZZLE_POINTS,
  TOTAL_ROUND_POINTS,
} from "../model";
import styles from "../Mapster.module.css";

type Props = {
  round: ActiveRound;
  remainingCount: number;
  onPlayNext: () => void;
  onSwitchMode: () => void;
};

export function RoundSummary({
  round,
  remainingCount,
  onPlayNext,
  onSwitchMode,
}: Props) {
  const totalScore = round.mainPoints + round.bonusPoints;
  const isPerfect = totalScore === TOTAL_ROUND_POINTS;
  const bonusCorrect = round.bonusRecords.filter((r) => r.isCorrect).length;

  return (
    <div className={styles.summaryCard}>
      <div className={styles.summaryTop}>
        <div className={`${styles.summaryScoreBadge} ${isPerfect ? styles.summaryScorePerfect : ""}`}>
          {isPerfect && <Trophy size={20} aria-hidden="true" />}
          <span>{totalScore}</span>
          <small>/ {TOTAL_ROUND_POINTS}</small>
        </div>
        <div>
          <h2>
            {isPerfect
              ? `Perfect! You mastered ${round.target.name}`
              : totalScore >= 70
              ? `Well done on ${round.target.name}!`
              : `Good try on ${round.target.name}`}
          </h2>
          <p className="ss-tool-caption">
            {round.target.name} is known for {round.target.knownFor}.
          </p>
        </div>
      </div>

      <div className={styles.summaryBreakdown}>
        <div className={styles.summaryStat}>
          <span>Main puzzle</span>
          <strong>
            {round.mainSolved
              ? `Solved (${round.guesses.length}/6) · +${MAIN_PUZZLE_POINTS}`
              : "Revealed · +0"}
          </strong>
        </div>
        <div className={styles.summaryStat}>
          <span>Bonus trivia</span>
          <strong>
            {bonusCorrect} / {round.bonusRecords.length} correct · +{round.bonusPoints}
          </strong>
        </div>
      </div>

      <div className={styles.summaryList} aria-label="Bonus question results">
        {round.bonusRecords.map((rec, idx) => (
          <div key={rec.questionId} className={styles.summaryRow}>
            <span className={styles.summaryRowLeft}>
              {rec.isCorrect ? (
                <CheckCircle2 size={16} className={styles.iconSuccess} aria-hidden="true" />
              ) : (
                <XCircle size={16} className={styles.iconDanger} aria-hidden="true" />
              )}
              <span>
                Q{idx + 1}: {rec.categoryLabel}
              </span>
            </span>
            <span className={styles.summaryRowPts}>
              +{rec.pointsAwarded}
            </span>
          </div>
        ))}
      </div>

      <div className="ss-tool-actions">
        <button type="button" className="ss-tool-button" onClick={onPlayNext}>
          {remainingCount > 0 ? "Play next place" : "View completion"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="ss-tool-button is-secondary"
          onClick={onSwitchMode}
        >
          Switch to {round.mode === "global" ? "National" : "Global"} mode
        </button>
      </div>
    </div>
  );
}
