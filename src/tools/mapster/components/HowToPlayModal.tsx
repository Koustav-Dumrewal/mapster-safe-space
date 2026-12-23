"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import styles from "../Mapster.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
};

const WALKTHROUGH_STEPS = [
  {
    id: "guess",
    badge: "Step 1 of 3",
    title: "Guess & uncover the flag",
    caption:
      "Each wrong guess opens 1 random tile and gives distance, direction, and proximity clues.",
  },
  {
    id: "trivia",
    badge: "Step 2 of 3",
    title: "Master 7 bonus trivia facts",
    caption:
      "After the main puzzle (+30 pts), answer 7 trivia questions one at a time (+10 pts each).",
  },
  {
    id: "modes",
    badge: "Step 3 of 3",
    title: "Switch modes anytime",
    caption:
      "Jump between Global flags and Indian state/UT boundaries — your exact progress stays saved.",
  },
] as const;

const SAMPLE_TILE_ORDER = [4, 0, 2, 5, 1, 3];

export function HowToPlayModal({ open, onClose }: Props) {
  const [step, setStep] = useState(0);
  const [subTick, setSubTick] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setSubTick(0);
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setAutoPlay(!prefersReduced);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        setAutoPlay(false);
        setStep((s) => (s + 1) % WALKTHROUGH_STEPS.length);
        setSubTick(0);
      }
      if (e.key === "ArrowLeft") {
        setAutoPlay(false);
        setStep((s) => (s - 1 + WALKTHROUGH_STEPS.length) % WALKTHROUGH_STEPS.length);
        setSubTick(0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Smooth sub-animation ticker inside each step
  useEffect(() => {
    if (!open || !autoPlay) return;
    const interval = window.setInterval(() => {
      setSubTick((prev) => {
        if (prev >= 3) {
          setStep((s) => (s + 1) % WALKTHROUGH_STEPS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 950);
    return () => window.clearInterval(interval);
  }, [open, autoPlay]);

  if (!open) return null;

  const active = WALKTHROUGH_STEPS[step];
  // In Step 1, progressively reveal tiles (0 -> 1 -> 2 -> all 6)
  const revealedDemoCount =
    step !== 0 ? 0 : !autoPlay ? 2 : subTick === 0 ? 0 : subTick === 1 ? 1 : subTick === 2 ? 2 : 6;
  const revealedDemoSet = new Set(SAMPLE_TILE_ORDER.slice(0, revealedDemoCount));

  // In Step 2, animate picking the right option on subTick >= 1
  const triviaDemoAnswered = step === 1 && (!autoPlay || subTick >= 1);

  // In Step 3, animate toggling between Global and National chips
  const demoNationalActive = step === 2 && (subTick === 1 || subTick === 2);

  const goToStep = (next: number) => {
    setAutoPlay(false);
    setStep((next + WALKTHROUGH_STEPS.length) % WALKTHROUGH_STEPS.length);
    setSubTick(2);
  };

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

        {/* Short Animated Walkthrough */}
        <section className={styles.walkthroughCard} aria-label="Interactive walkthrough">
          <div className={styles.walkthroughTop}>
            <span className={styles.walkthroughBadge}>{active.badge}</span>
            <button
              type="button"
              className={styles.walkthroughPlayBtn}
              onClick={() => setAutoPlay((p) => !p)}
              aria-label={autoPlay ? "Pause walkthrough" : "Play walkthrough"}
            >
              {autoPlay ? (
                <>
                  <Pause size={13} aria-hidden="true" /> Pause
                </>
              ) : (
                <>
                  <Play size={13} aria-hidden="true" /> Play
                </>
              )}
            </button>
          </div>

          <div className={styles.walkthroughStage}>
            {step === 0 && (
              <div className={styles.demoFlagScene} key="step-guess">
                <div className={styles.demoFlagGrid} aria-hidden="true">
                  {Array.from({ length: 6 }, (_, i) => {
                    const isOpen = revealedDemoSet.has(i);
                    const col = i % 3;
                    const row = Math.floor(i / 3);
                    const posX = col === 0 ? "0%" : col === 1 ? "50%" : "100%";
                    const posY = row === 0 ? "0%" : "100%";
                    return (
                      <div
                        key={i}
                        className={`${styles.demoTile} ${
                          isOpen ? styles.demoTileOpen : styles.demoTileCovered
                        }`}
                      >
                        {isOpen ? (
                          <span
                            className={`${styles.demoSlice} fi fi-lb`}
                            style={{
                              backgroundSize: "300% 200%",
                              backgroundPosition: `${posX} ${posY}`,
                            }}
                          />
                        ) : (
                          <span>?</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className={styles.demoGuessCol}>
                  <div
                    className={`${styles.demoRow} ${
                      revealedDemoCount >= 1 ? styles.demoRowVisible : ""
                    }`}
                  >
                    <span>Chile</span>
                    <span className={styles.demoArrow}>↗</span>
                    <span>32%</span>
                  </div>
                  <div
                    className={`${styles.demoRow} ${
                      revealedDemoCount >= 2 ? styles.demoRowVisible : ""
                    }`}
                  >
                    <span>Finland</span>
                    <span className={styles.demoArrow}>↘</span>
                    <span>83%</span>
                  </div>
                  <div
                    className={`${styles.demoRow} ${styles.demoRowWin} ${
                      revealedDemoCount === 6 ? styles.demoRowVisible : ""
                    }`}
                  >
                    <span>Lebanon</span>
                    <span className={styles.demoArrow}>🎉</span>
                    <span>100%</span>
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className={styles.demoTriviaScene} key="step-trivia">
                <div className={styles.demoTriviaHead}>
                  <span className={styles.demoChip}>Capital</span>
                  <span className={styles.demoMeta}>Bonus 1 of 7 · +10 pts</span>
                </div>
                <p className={styles.demoQuestion}>
                  What is the capital city of Lebanon?
                </p>
                <div className={styles.demoOptions}>
                  <span className={styles.demoOpt}>A · Cairo</span>
                  <span
                    className={`${styles.demoOpt} ${
                      triviaDemoAnswered ? styles.demoOptCorrect : ""
                    }`}
                  >
                    B · Beirut {triviaDemoAnswered ? "✓" : ""}
                  </span>
                </div>
                <div className={styles.demoDots} aria-hidden="true">
                  <span className={`${styles.demoDot} ${styles.demoDotDone}`}>★</span>
                  <span
                    className={`${styles.demoDot} ${
                      triviaDemoAnswered ? styles.demoDotDone : styles.demoDotActive
                    }`}
                  >
                    1
                  </span>
                  <span className={styles.demoDot}>2</span>
                  <span className={styles.demoDot}>3</span>
                  <span className={styles.demoDot}>4</span>
                  <span className={styles.demoDot}>5</span>
                  <span className={styles.demoDot}>6</span>
                  <span className={styles.demoDot}>7</span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className={styles.demoModesScene} key="step-modes">
                <div className={styles.demoModeRow}>
                  <span
                    className={`${styles.demoModeChip} ${
                      !demoNationalActive ? styles.demoModeChipActive : ""
                    }`}
                  >
                    Global (Flags)
                  </span>
                  <span className={styles.demoSwapIcon} aria-hidden="true">
                    ⇄
                  </span>
                  <span
                    className={`${styles.demoModeChip} ${
                      demoNationalActive ? styles.demoModeChipActive : ""
                    }`}
                  >
                    National (India)
                  </span>
                </div>
                <div className={styles.demoScoreWrap}>
                  <div className={styles.demoScoreLabels}>
                    <span>Main puzzle: 30</span>
                    <span>7 × Bonus: 70</span>
                    <strong>100 pts</strong>
                  </div>
                  <div className={styles.demoScoreTrack}>
                    <div
                      className={styles.demoScoreMain}
                      style={{ width: subTick >= 0 ? "30%" : "0%" }}
                    />
                    <div
                      className={styles.demoScoreBonus}
                      style={{
                        width:
                          subTick === 0
                            ? "15%"
                            : subTick === 1
                            ? "35%"
                            : subTick === 2
                            ? "55%"
                            : "70%",
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className={styles.walkthroughText}>
            <strong>{active.title}</strong>
            <span>{active.caption}</span>
          </div>

          <div className={styles.walkthroughNav}>
            <button
              type="button"
              className={styles.walkthroughNavBtn}
              onClick={() => goToStep(step - 1)}
              aria-label="Previous step"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <div className={styles.walkthroughDots} role="tablist" aria-label="Walkthrough steps">
              {WALKTHROUGH_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === step}
                  aria-label={`Go to ${s.title}`}
                  className={`${styles.walkthroughDot} ${
                    idx === step ? styles.walkthroughDotActive : ""
                  }`}
                  onClick={() => goToStep(idx)}
                />
              ))}
            </div>
            <button
              type="button"
              className={styles.walkthroughNavBtn}
              onClick={() => goToStep(step + 1)}
              aria-label="Next step"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </section>

        <p className={styles.modalLead}>
          Guess the flag (or state boundary) in up to <strong>6 guesses</strong>.
          In Global mode, the flag is split into <strong>6 parts</strong> and one
          random part is revealed with each guess. Then answer{" "}
          <strong>7 bonus trivia questions</strong> to score up to{" "}
          <strong>100 points</strong>. Places never repeat until you have
          explored them all.
        </p>

        <div className={styles.helpModes}>
          <div className={styles.helpModeBox}>
            <strong>Global mode</strong>
            <span>Guess world flags, then answer country trivia.</span>
          </div>
          <div className={styles.helpModeBox}>
            <strong>National mode</strong>
            <span>
              Guess Indian state &amp; union territory boundaries, then master 7
              trivia facts.
            </span>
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

        <div className={styles.modalFooter}>
          <button type="button" className="ss-tool-button" onClick={onClose}>
            Got it, let&apos;s play
          </button>
        </div>
      </div>
    </div>
  );
}
