"use client";

import React from "react";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import type { BonusQuestion } from "../types";
import { BONUS_QUESTION_COUNT, BONUS_QUESTION_POINTS } from "../model";
import { CountryShapeOptions } from "./CountryShapeOptions";
import { WorldMapPicker } from "./WorldMapPicker";
import styles from "../Mapster.module.css";

type Props = {
  question: BonusQuestion;
  index: number; // 0..6
  answered: boolean;
  selectedAnswer: string | null;
  targetName: string;
  targetIsoNumeric?: string;
  onAnswer: (value: string, displayLabel?: string) => void;
  onNext: () => void;
};

export function BonusQuestionCard({
  question,
  index,
  answered,
  selectedAnswer,
  targetName,
  targetIsoNumeric,
  onAnswer,
  onNext,
}: Props) {
  const isCorrect = answered && selectedAnswer === question.correctAnswer;
  const isLast = index >= BONUS_QUESTION_COUNT - 1;

  return (
    <div className={styles.bonusCard}>
      <div className={styles.bonusHeader}>
        <span className={styles.categoryChip}>{question.categoryLabel}</span>
        <span className={styles.bonusStep}>
          Bonus {index + 1} of {BONUS_QUESTION_COUNT} · {BONUS_QUESTION_POINTS} pts
        </span>
      </div>

      <h2 className={styles.bonusPrompt}>{question.prompt}</h2>

      {question.hint && !answered && (
        <p className={styles.bonusHint}>{question.hint}</p>
      )}

      {question.kind === "world_map_click" && targetIsoNumeric ? (
        <WorldMapPicker
          targetIsoNumeric={targetIsoNumeric}
          targetName={targetName}
          answered={answered}
          selectedIsoNumeric={selectedAnswer}
          onSelectCountry={(iso, label) => onAnswer(iso, label)}
        />
      ) : question.kind === "country_shape" && question.shapeOptionIds ? (
        <CountryShapeOptions
          isoNumericIds={question.shapeOptionIds}
          labels={question.options}
          correctAnswer={question.correctAnswer}
          selectedAnswer={selectedAnswer}
          answered={answered}
          onSelect={(label) => onAnswer(label)}
        />
      ) : (
        <div
          className={
            question.kind === "two_truths_lie"
              ? styles.optionStack
              : styles.optionGrid
          }
        >
          {question.options.map((opt, idx) => {
            const isOptCorrect = opt === question.correctAnswer;
            const isOptSelected = opt === selectedAnswer;

            let stateClass = "";
            if (answered) {
              if (isOptCorrect) stateClass = styles.optionCorrect;
              else if (isOptSelected) stateClass = styles.optionWrong;
            }

            return (
              <button
                key={`${question.id}-opt-${idx}`}
                type="button"
                disabled={answered}
                onClick={() => onAnswer(opt)}
                className={`${styles.optionBtn} ${stateClass}`}
              >
                <span className={styles.optionLetter} aria-hidden="true">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className={styles.optionText}>{opt}</span>
                {answered && isOptCorrect && (
                  <CheckCircle2 size={18} aria-hidden="true" className={styles.optIcon} />
                )}
                {answered && isOptSelected && !isOptCorrect && (
                  <XCircle size={18} aria-hidden="true" className={styles.optIcon} />
                )}
              </button>
            );
          })}
        </div>
      )}

      {answered && (
        <div
          className={`ss-tool-feedback ${
            isCorrect ? "is-success" : "is-error"
          } ${styles.feedbackRow}`}
          role="status"
        >
          <div>
            <strong>
              {isCorrect
                ? `Correct! +${BONUS_QUESTION_POINTS} points.`
                : "Not quite this time."}
            </strong>{" "}
            <span>{question.explanation}</span>
          </div>
          <button
            type="button"
            className="ss-tool-button"
            onClick={onNext}
          >
            {isLast ? "See round summary" : "Next question"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
