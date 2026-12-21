"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Compass,
  Flag,
  HelpCircle,
  MapPin,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowRight,
} from "lucide-react";
import type {
  ActiveRound,
  AnyPlace,
  GameMode,
  StoredProgress,
  ToolProps,
} from "./types";
import {
  BONUS_QUESTION_COUNT,
  BONUS_QUESTION_POINTS,
  MAIN_PUZZLE_POINTS,
  MAX_GUESSES,
  TOTAL_ROUND_POINTS,
  createRound,
  evaluateGuess,
  getPlacesForMode,
  pickNextPlace,
  replaceSpoiledBonusQuestions,
} from "./model";
import {
  defaultProgress,
  loadProgress,
  markPlaceSeen,
  resetModeSeen,
  saveProgress,
} from "./storage";
import {
  playCorrectSound,
  playGrandStreakSound,
  playPerfectSound,
  playStreakSound,
  playTileRevealSound,
  playWrongSound,
} from "./sound";
import { recordCompletedRoundRemote } from "@/lib/supabase/mapsterSync";
import { FlagDisplay } from "./components/FlagDisplay";
import { StateSilhouette } from "./components/StateSilhouette";
import { GuessHistory } from "./components/GuessHistory";
import { BonusQuestionCard } from "./components/BonusQuestionCard";
import { RoundSummary } from "./components/RoundSummary";
import { HowToPlayModal } from "./components/HowToPlayModal";
import {
  CelebrationEffect,
  type CelebrationKind,
} from "./components/CelebrationEffect";
import styles from "./Mapster.module.css";

export type MapsterProps = ToolProps & {
  initialMode?: GameMode;
};

type ModeMap<T> = Record<GameMode, T>;

export function Mapster({
  initialMode = "global",
  soundEnabled: hostSoundEnabled,
  reducedMotion: hostReducedMotion,
  onEvent,
  onExit,
}: MapsterProps) {
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [progress, setProgress] = useState<StoredProgress>(defaultProgress);

  // Preserve independent puzzle & progress per mode when switching between Global & National
  const [roundsByMode, setRoundsByMode] = useState<ModeMap<ActiveRound | null>>({
    global: null,
    national: null,
  });
  const [streaksByMode, setStreaksByMode] = useState<ModeMap<number>>({
    global: 0,
    national: 0,
  });
  const [completedByMode, setCompletedByMode] = useState<ModeMap<boolean>>({
    global: false,
    national: false,
  });
  const [queryByMode, setQueryByMode] = useState<ModeMap<string>>({
    global: "",
    national: "",
  });

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [guessError, setGuessError] = useState<string | null>(null);

  const [helpOpen, setHelpOpen] = useState(false);
  const [localSoundEnabled, setLocalSoundEnabled] = useState(true);
  const [celebration, setCelebration] = useState<CelebrationKind>(null);
  const [celebrationStreak, setCelebrationStreak] = useState(0);

  const celebrationTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const soundOn = hostSoundEnabled ?? localSoundEnabled;
  const reducedMotion = hostReducedMotion ?? false;

  const round = roundsByMode[mode];
  const streak = streaksByMode[mode];
  const allCompletedMode = completedByMode[mode];
  const query = queryByMode[mode];

  const triggerCelebration = (kind: CelebrationKind, streakVal = 0) => {
    setCelebration(kind);
    setCelebrationStreak(streakVal);
    if (celebrationTimerRef.current) {
      window.clearTimeout(celebrationTimerRef.current);
    }
    const duration =
      kind === "grand_streak" ? 4200 : kind === "perfect" ? 3800 : 2300;
    celebrationTimerRef.current = window.setTimeout(() => {
      setCelebration(null);
    }, duration);
  };

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  /**
   * Starts a fresh puzzle for the specified mode.
   * NOTE: Does NOT mark the place as "seen" yet — places are only marked seen
   * once the round is actually completed, so unattempted/reloaded puzzles can return.
   */
  const startNewRound = (targetMode: GameMode, currentProgress: StoredProgress) => {
    const nextPlace = pickNextPlace(targetMode, currentProgress);
    setQueryByMode((prev) => ({ ...prev, [targetMode]: "" }));
    setGuessError(null);
    setDropdownOpen(false);
    setCelebration(null);
    // Always reset streak count to 0 when moving to a new puzzle
    setStreaksByMode((prev) => ({ ...prev, [targetMode]: 0 }));

    if (!nextPlace) {
      setRoundsByMode((prev) => ({ ...prev, [targetMode]: null }));
      setCompletedByMode((prev) => ({ ...prev, [targetMode]: true }));
      return;
    }

    setCompletedByMode((prev) => ({ ...prev, [targetMode]: false }));
    setRoundsByMode((prev) => ({
      ...prev,
      [targetMode]: createRound(targetMode, nextPlace),
    }));
  };

  useEffect(() => {
    const loaded = loadProgress();
    setProgress(loaded);
    setHydrated(true);
    onEvent?.({ action: "view" });
    startNewRound(initialMode, loaded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allPlaces = useMemo(() => {
    return [...getPlacesForMode(mode)].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [mode]);

  const seenCount =
    mode === "global"
      ? progress.seenGlobalIds.length
      : progress.seenNationalIds.length;
  const remainingCount = Math.max(0, allPlaces.length - seenCount);

  /**
   * Lists ALL valid unguessed places when input is empty or whitespace (e.g. pressing Space),
   * and filters strictly to places containing the typed sequence of characters.
   */
  const filteredSuggestions = useMemo(() => {
    if (!round) return [];
    const guessedIds = new Set(round.guesses.map((g) => g.placeId));
    const term = query.trim().toLowerCase();
    return allPlaces
      .filter((p) => !guessedIds.has(p.id))
      .filter((p) => !term || p.name.toLowerCase().includes(term));
  }, [allPlaces, query, round]);

  /**
   * Switching between Global and National preserves each mode's exact active puzzle & progress.
   * Only creates a puzzle if that mode hasn't been opened yet.
   */
  const handleModeSwitch = (nextMode: GameMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setGuessError(null);
    setDropdownOpen(false);
    setCelebration(null);

    if (!roundsByMode[nextMode] && !completedByMode[nextMode]) {
      startNewRound(nextMode, progress);
    }
  };

  const handleResetMode = () => {
    const cleared = resetModeSeen(progress, mode);
    setProgress(cleared);
    saveProgress(cleared);
    startNewRound(mode, cleared);
  };

  const applyStreakUpdate = (
    targetMode: GameMode,
    isCorrect: boolean,
    currentBestProgress: StoredProgress
  ): StoredProgress => {
    if (isCorrect) {
      const nextStreak = streaksByMode[targetMode] + 1;
      setStreaksByMode((prev) => ({ ...prev, [targetMode]: nextStreak }));
      const nextBest = Math.max(currentBestProgress.bestStreak, nextStreak);
      const updatedProgress: StoredProgress = {
        ...currentBestProgress,
        currentStreak: nextStreak,
        bestStreak: nextBest,
      };
      setProgress(updatedProgress);
      saveProgress(updatedProgress);

      if (nextStreak >= 8) {
        playGrandStreakSound(soundOn);
        triggerCelebration("grand_streak", nextStreak);
      } else if (nextStreak >= 3) {
        playStreakSound(soundOn, nextStreak);
        triggerCelebration("streak", nextStreak);
      } else {
        playCorrectSound(soundOn);
      }
      return updatedProgress;
    }

    // Wrong guess/answer resets streak to 0
    setStreaksByMode((prev) => ({ ...prev, [targetMode]: 0 }));
    const updatedProgress: StoredProgress = {
      ...currentBestProgress,
      currentStreak: 0,
    };
    setProgress(updatedProgress);
    saveProgress(updatedProgress);
    return updatedProgress;
  };

  const setActiveRound = (nextRound: ActiveRound) => {
    setRoundsByMode((prev) => ({ ...prev, [nextRound.mode]: nextRound }));
  };

  /** Immediately replaces any upcoming bonus questions whose answer was revealed by a hint */
  const handleHintRevealed = (spoiledKinds: ActiveRound["bonusQuestions"][number]["kind"][]) => {
    if (!round) return;
    const merged = Array.from(
      new Set([...(round.hintTopicsUsed ?? []), ...spoiledKinds])
    );
    const updatedQuestions = replaceSpoiledBonusQuestions(round, merged);
    setActiveRound({
      ...round,
      hintTopicsUsed: merged,
      bonusQuestions: updatedQuestions,
    });
  };

  const handleSubmitGuess = (selectedPlace?: AnyPlace) => {
    if (!round || round.phase !== "main" || round.mainSolved || round.mainRevealed) {
      return;
    }

    const match =
      selectedPlace ??
      allPlaces.find(
        (p) => p.name.toLowerCase() === query.trim().toLowerCase()
      );

    if (!match) {
      setGuessError(
        mode === "global"
          ? "Pick a valid country from the list."
          : "Pick a valid Indian state or union territory from the list."
      );
      return;
    }

    if (round.guesses.some((g) => g.placeId === match.id)) {
      setGuessError(`You already guessed ${match.name}. Try another place.`);
      return;
    }

    setGuessError(null);
    setQueryByMode((prev) => ({ ...prev, [mode]: "" }));
    setDropdownOpen(false);

    const result = evaluateGuess(mode, round.target, match);
    const nextGuesses = [...round.guesses, result];

    if (result.isCorrect) {
      applyStreakUpdate(mode, true, progress);
      setActiveRound({
        ...round,
        guesses: nextGuesses,
        revealedTiles: [0, 1, 2, 3, 4, 5],
        mainSolved: true,
        mainPoints: MAIN_PUZZLE_POINTS,
      });
    } else if (nextGuesses.length >= MAX_GUESSES) {
      applyStreakUpdate(mode, false, progress);
      playWrongSound(soundOn);
      setActiveRound({
        ...round,
        guesses: nextGuesses,
        revealedTiles: [0, 1, 2, 3, 4, 5],
        mainRevealed: true,
        mainPoints: 0,
      });
    } else {
      // Reveal 1 random hidden flag part with each wrong guess
      applyStreakUpdate(mode, false, progress);
      const nextRevealCount = Math.min(6, round.revealedTiles.length + 1);
      const nextTiles = round.tileRevealOrder.slice(0, nextRevealCount);
      if (mode === "global") {
        playTileRevealSound(soundOn);
      } else {
        playWrongSound(soundOn);
      }
      setActiveRound({
        ...round,
        guesses: nextGuesses,
        revealedTiles: nextTiles,
      });
    }
  };

  const handleStartBonus = () => {
    if (!round) return;
    setActiveRound({
      ...round,
      phase: "bonus",
      bonusIndex: 0,
      currentQuestionAnswered: false,
      lastSelectedAnswer: null,
    });
  };

  const handleBonusAnswer = (value: string) => {
    if (!round || round.phase !== "bonus" || round.currentQuestionAnswered) return;
    const currentQ = round.bonusQuestions[round.bonusIndex];
    if (!currentQ) return;

    const isCorrect = value === currentQ.correctAnswer;
    const awarded = isCorrect ? BONUS_QUESTION_POINTS : 0;

    if (!isCorrect) {
      playWrongSound(soundOn);
    }
    applyStreakUpdate(round.mode, isCorrect, progress);

    setActiveRound({
      ...round,
      currentQuestionAnswered: true,
      lastSelectedAnswer: value,
      bonusPoints: round.bonusPoints + awarded,
      bonusRecords: [
        ...round.bonusRecords,
        {
          questionId: currentQ.id,
          categoryLabel: currentQ.categoryLabel,
          kind: currentQ.kind,
          selectedAnswer: value,
          correctAnswer: currentQ.correctAnswer,
          isCorrect,
          pointsAwarded: awarded,
        },
      ],
    });
  };

  const handleNextBonus = () => {
    if (!round || round.phase !== "bonus") return;

    const isLast = round.bonusIndex >= round.bonusQuestions.length - 1;
    if (!isLast) {
      setActiveRound({
        ...round,
        bonusIndex: round.bonusIndex + 1,
        currentQuestionAnswered: false,
        lastSelectedAnswer: null,
      });
      return;
    }

    const finalScore = round.mainPoints + round.bonusPoints;
    const isPerfect = finalScore === TOTAL_ROUND_POINTS;

    // Mark the place as seen ONLY once the round is actually completed
    const withSeen = markPlaceSeen(progress, round.mode, round.target.id);
    const nextProgress: StoredProgress = {
      ...withSeen,
      totalRoundsPlayed: withSeen.totalRoundsPlayed + 1,
      totalPointsEarned: withSeen.totalPointsEarned + finalScore,
      perfectRounds: withSeen.perfectRounds + (isPerfect ? 1 : 0),
    };
    setProgress(nextProgress);
    saveProgress(nextProgress);

    if (isPerfect) {
      playPerfectSound(soundOn);
      triggerCelebration("perfect");
    }

    if (!round.completedEventSent) {
      onEvent?.({ action: "complete", roundId: round.roundId });
      void recordCompletedRoundRemote({
        roundId: round.roundId,
        mode: round.mode,
        placeId: round.target.id,
        score: finalScore,
        mainSolved: round.mainSolved,
        guessCount: round.guesses.length,
        bonusCorrectCount: round.bonusRecords.filter((r) => r.isCorrect).length,
        bestStreak: nextProgress.bestStreak,
      });
    }

    setActiveRound({
      ...round,
      phase: "summary",
      completedEventSent: true,
    });
  };

  const currentScore = round ? round.mainPoints + round.bonusPoints : 0;
  const activeBonusQ =
    round && round.phase === "bonus"
      ? round.bonusQuestions[round.bonusIndex]
      : null;

  return (
    <div className={styles.mapsterRoot}>
      <CelebrationEffect
        kind={celebration}
        streakCount={celebrationStreak}
        reducedMotion={reducedMotion}
      />

      <HowToPlayModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* Top Bar */}
      <header className={styles.topBar}>
        <div className={styles.brandGroup}>
          <div className={styles.logoMark} aria-hidden="true">
            <Compass size={22} />
          </div>
          <div>
            <h1 className={styles.title}>Mapster</h1>
            <p className={styles.subtitle}>
              {mode === "global"
                ? "Guess the flag, then master 7 world trivia facts."
                : "Guess the Indian state or UT boundary, then master 7 trivia facts."}
            </p>
          </div>
        </div>

        <div className={styles.topControls}>
          <div className={styles.statPills} aria-label="Score">
            <span className={styles.scorePill}>
              Score <strong>{currentScore}</strong> / {TOTAL_ROUND_POINTS}
            </span>
          </div>

          <div className={styles.utilityButtons}>
            {hostSoundEnabled === undefined && (
              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setLocalSoundEnabled((prev) => !prev)}
                aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
                aria-pressed={soundOn}
              >
                {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            )}
            <button
              type="button"
              className={`${styles.iconButton} ${styles.helpButton}`}
              onClick={() => setHelpOpen(true)}
              aria-label="How to play"
              title="How to play"
            >
              <HelpCircle size={18} aria-hidden="true" />
              <span>How to play</span>
            </button>
            {onExit && (
              <button
                type="button"
                className="ss-tool-button is-secondary"
                onClick={onExit}
              >
                Back
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mode Switcher */}
      <nav className={styles.modeBar} aria-label="Game mode">
        <div className={styles.modeTabs}>
          <button
            type="button"
            className="ss-tool-chip"
            aria-pressed={mode === "global"}
            onClick={() => handleModeSwitch("global")}
          >
            <Flag size={15} aria-hidden="true" />
            Global (Flags)
          </button>
          <button
            type="button"
            className="ss-tool-chip"
            aria-pressed={mode === "national"}
            onClick={() => handleModeSwitch("national")}
          >
            <MapPin size={15} aria-hidden="true" />
            National (India)
          </button>
        </div>
      </nav>

      {/* Main Responsive Workspace */}
      {!hydrated ? (
        <div className="ss-tool-panel">
          <p className="ss-tool-caption">Preparing your next destination…</p>
        </div>
      ) : allCompletedMode ? (
        <section className={`ss-tool-panel ${styles.completedCard}`}>
          <h2>
            You explored every{" "}
            {mode === "global" ? "country" : "state & union territory"}!
          </h2>
          <p className="ss-tool-caption">
            Total rounds played: <strong>{progress.totalRoundsPlayed}</strong> ·
            Perfect 100-pt rounds: <strong>{progress.perfectRounds}</strong> ·
            Best streak: <strong>{progress.bestStreak}</strong>
          </p>
          <div className="ss-tool-actions">
            <button
              type="button"
              className="ss-tool-button"
              onClick={handleResetMode}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Reset {mode === "global" ? "Global" : "National"} deck &amp; replay
            </button>
            <button
              type="button"
              className="ss-tool-button is-secondary"
              onClick={() =>
                handleModeSwitch(mode === "global" ? "national" : "global")
              }
            >
              Try {mode === "global" ? "National" : "Global"} mode
            </button>
          </div>
        </section>
      ) : round ? (
        <div
          className={`${styles.workspace} ${
            round.phase === "bonus" && activeBonusQ?.kind === "world_map_click"
              ? styles.workspaceMapFocus
              : ""
          }`}
        >
          {/* Left Column on PC / Top Card on Mobile: Visual Stage */}
          <section className={styles.visualStage} aria-label="Puzzle clue">
            <div className={styles.stageHeader}>
              <span className={styles.stageLabel}>
                {round.phase === "main"
                  ? mode === "global"
                    ? "Mystery Flag · 30 pts"
                    : "Mystery Boundary · 30 pts"
                  : round.target.name}
              </span>
              {round.phase !== "main" && (
                <span className={styles.stageMeta}>
                  {round.target.mode === "global"
                    ? round.target.continent
                    : `${round.target.region} India`}
                </span>
              )}
            </div>

            {round.target.mode === "global" ? (
              <FlagDisplay
                iso2={round.target.iso2}
                revealedTiles={round.revealedTiles}
                fullyRevealed={round.mainSolved || round.mainRevealed}
                revealedName={
                  round.mainSolved || round.mainRevealed
                    ? round.target.name
                    : undefined
                }
                regionHint={round.target.subregion || round.target.continent}
                onHintReveal={() =>
                  handleHintRevealed(["continent", "subregion"])
                }
              />
            ) : (
              <StateSilhouette
                mapId={round.target.geojsonName}
                isUnionTerritory={round.target.isUnionTerritory}
                revealedName={
                  round.mainSolved || round.mainRevealed
                    ? round.target.name
                    : undefined
                }
                regionHint={round.target.region}
                onHintReveal={() => handleHintRevealed(["region"])}
              />
            )}

            <div className={styles.roundMeter} aria-label="Round progress">
              <div
                className={`${styles.meterDot} ${
                  round.mainSolved
                    ? styles.meterDone
                    : round.mainRevealed
                    ? styles.meterMissed
                    : styles.meterActive
                }`}
                title="Main puzzle"
              >
                {round.mainSolved ? "✓" : "★"}
              </div>
              {round.bonusQuestions.map((bq, idx) => {
                const rec = round.bonusRecords[idx];
                const isCurrent =
                  round.phase === "bonus" && round.bonusIndex === idx;
                return (
                  <div
                    key={bq.id}
                    className={`${styles.meterDot} ${
                      rec
                        ? rec.isCorrect
                          ? styles.meterDone
                          : styles.meterMissed
                        : isCurrent
                        ? styles.meterActive
                        : ""
                    }`}
                    title={`Bonus ${idx + 1}`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Column on PC / Lower Panel on Mobile: Active Task */}
          <section className={styles.actionStage} aria-label="Game area">
            {round.phase === "main" && (
              <div className={styles.mainPuzzlePanel}>
                <div className={styles.panelHeader}>
                  <h2>
                    {mode === "global"
                      ? "GUESS THE FLAG!"
                      : "GUESS THE STATE / UT!"}
                  </h2>
                  <span className="ss-tool-caption">
                    {MAX_GUESSES - round.guesses.length} guesses left · Distance,
                    direction &amp; proximity clues after each try.
                  </span>
                </div>

                {!round.mainSolved && !round.mainRevealed && (
                  <form
                    className={styles.guessForm}
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSubmitGuess();
                    }}
                  >
                    <div className={styles.comboboxWrap}>
                      <label htmlFor="mapster-guess-input" className={styles.visuallyHidden}>
                        {mode === "global"
                          ? "Search for a country"
                          : "Search for an Indian state or union territory"}
                      </label>
                      <input
                        ref={inputRef}
                        id="mapster-guess-input"
                        type="text"
                        autoComplete="off"
                        value={query}
                        placeholder={
                          mode === "global"
                            ? "Type a country name (or press Space for all)..."
                            : "Type an Indian state or UT (or press Space for all)..."
                        }
                        onFocus={() => setDropdownOpen(true)}
                        onBlur={() => {
                          window.setTimeout(() => setDropdownOpen(false), 160);
                        }}
                        onChange={(e) => {
                          setQueryByMode((prev) => ({
                            ...prev,
                            [mode]: e.target.value,
                          }));
                          setDropdownOpen(true);
                          setGuessError(null);
                        }}
                        className={styles.guessInput}
                      />

                      {dropdownOpen && filteredSuggestions.length > 0 && (
                        <ul
                          className={styles.suggestionList}
                          role="listbox"
                          aria-label="Matching places"
                        >
                          {filteredSuggestions.map((place) => (
                            <li key={place.id}>
                              <button
                                type="button"
                                className={styles.suggestionBtn}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleSubmitGuess(place)}
                              >
                                {place.name}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <button type="submit" className="ss-tool-button">
                      Guess
                    </button>
                  </form>
                )}

                {guessError && (
                  <p className="ss-tool-feedback is-warning" role="alert">
                    {guessError}
                  </p>
                )}

                <GuessHistory guesses={round.guesses} />

                {(round.mainSolved || round.mainRevealed) && (
                  <div
                    className={`ss-tool-feedback ${
                      round.mainSolved ? "is-success" : "is-warning"
                    } ${styles.feedbackRow}`}
                    role="status"
                  >
                    <div>
                      <strong>
                        {round.mainSolved
                          ? `Spot on! It's ${round.target.name} (+${MAIN_PUZZLE_POINTS} pts).`
                          : `Out of guesses — it was ${round.target.name}.`}
                      </strong>{" "}
                      <span>
                        Now answer {BONUS_QUESTION_COUNT} bonus questions (
                        {BONUS_QUESTION_POINTS} pts each) to learn more!
                      </span>
                    </div>
                    <button
                      type="button"
                      className="ss-tool-button"
                      onClick={handleStartBonus}
                    >
                      Start bonus trivia
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {round.phase === "bonus" && activeBonusQ && (
              <BonusQuestionCard
                question={activeBonusQ}
                index={round.bonusIndex}
                answered={round.currentQuestionAnswered}
                selectedAnswer={round.lastSelectedAnswer}
                targetName={round.target.name}
                targetIsoNumeric={
                  round.target.mode === "global"
                    ? round.target.isoNumeric
                    : undefined
                }
                onAnswer={handleBonusAnswer}
                onNext={handleNextBonus}
                onHintReveal={() => {
                  if (activeBonusQ.kind === "world_map_click") {
                    handleHintRevealed(["continent", "subregion"]);
                  }
                }}
              />
            )}

            {round.phase === "summary" && (
              <RoundSummary
                round={round}
                remainingCount={remainingCount}
                onPlayNext={() => startNewRound(mode, progress)}
                onSwitchMode={() =>
                  handleModeSwitch(mode === "global" ? "national" : "global")
                }
              />
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
