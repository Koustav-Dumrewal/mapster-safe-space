"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import styles from "../Mapster.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function HowToPlayModal({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mapster-help-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modalCard}>
        <div className={styles.modalHeader}>
          <h2 id="mapster-help-title">How to play</h2>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close how to play"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p className={styles.modalLead}>
          Identify the mystery place in up to <strong>6 guesses</strong>, then
          answer <strong>7 bonus trivia questions</strong> to score up to{" "}
          <strong>100 points</strong>. There is no daily limit, and places never
          repeat until you have explored them all.
        </p>

        <div className={styles.helpModes}>
          <div className={styles.helpModeBox}>
            <strong>Global mode</strong>
            <span>Guess world flags, then answer country trivia &amp; click the world map.</span>
          </div>
          <div className={styles.helpModeBox}>
            <strong>National mode</strong>
            <span>Guess Indian state &amp; union territory boundaries, then answer India trivia.</span>
          </div>
        </div>

        <div className={styles.helpScoring}>
          <span>Main puzzle: <strong>30 pts</strong></span>
          <span>7 bonus questions: <strong>10 pts each</strong></span>
          <span>Total: <strong>100 pts</strong></span>
        </div>

        <hr className={styles.modalDivider} />

        <h3>Examples</h3>
        <div className={styles.exampleBlock}>
          <div className={styles.exampleRow}>
            <span className={styles.exampleCellName}>Chile</span>
            <span className={styles.exampleCellDist}>13,557 km</span>
            <span className={styles.exampleCellArrow} aria-label="North-East">↗</span>
            <span className={styles.exampleCellPct}>32%</span>
          </div>
          <p className={styles.exampleCaption}>
            Your guess <strong>Chile</strong> is 13,557 km away, the target is to
            the <strong>North-East</strong>, and proximity is <strong>32%</strong>.
          </p>
        </div>

        <div className={styles.exampleBlock}>
          <div className={styles.exampleRow}>
            <span className={styles.exampleCellName}>Finland</span>
            <span className={styles.exampleCellDist}>3,206 km</span>
            <span className={styles.exampleCellArrow} aria-label="South-East">↘</span>
            <span className={styles.exampleCellPct}>83%</span>
          </div>
          <p className={styles.exampleCaption}>
            Your second guess <strong>Finland</strong> is much closer! 3,206 km
            away, <strong>South-East</strong>, and <strong>83%</strong> proximity.
          </p>
        </div>

        <div className={styles.exampleBlock}>
          <div className={`${styles.exampleRow} ${styles.exampleRowWin}`}>
            <span className={styles.exampleCellName}>Lebanon</span>
            <span className={styles.exampleCellDist}>0 km</span>
            <span className={styles.exampleCellArrow} aria-label="Correct">🎉</span>
            <span className={styles.exampleCellPct}>100%</span>
          </div>
          <p className={styles.exampleCaption}>
            Next guess, <strong>Lebanon</strong>, is the target! +30 points and
            the 7 bonus questions begin.
          </p>
        </div>

        <p className={styles.modalTip}>
          Tip: Answer <strong>3 or more</strong> correctly in a row for a streak
          celebration, and hit <strong>100 points</strong> in a round for a
          special finale effect.
        </p>

        <div className={styles.modalFooter}>
          <button type="button" className="ss-tool-button" onClick={onClose}>
            Got it, let&apos;s play
          </button>
        </div>
      </div>
    </div>
  );
}
