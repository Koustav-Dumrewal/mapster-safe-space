"use client";

import React, { useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import styles from "../Mapster.module.css";

type Props = {
  iso2: string;
  revealedName?: string;
  /** Indices (0..5) of the 3x2 grid tiles that are currently revealed */
  revealedTiles: number[];
  /** When true, show the complete flag with no grid overlay */
  fullyRevealed: boolean;
  /** Non-spoiling region hint (only revealed on button click) */
  regionHint?: string;
  onHintReveal?: () => void;
};

const TOTAL_TILES = 6;
const COLS = 3;
const ROWS = 2;

export function FlagDisplay({
  iso2,
  revealedName,
  revealedTiles,
  fullyRevealed,
  regionHint,
  onHintReveal,
}: Props) {
  const revealedSet = new Set(revealedTiles);
  const code = iso2.toLowerCase();
  const [hintOpen, setHintOpen] = useState(false);

  // Reset hint toggle whenever a new country flag loads
  useEffect(() => {
    setHintOpen(false);
  }, [code]);

  return (
    <div className={styles.flagStage}>
      {/*
        Preload the flag SVG offscreen so revealed slices appear instantaneously
        with zero loading flicker and zero visible seams inside the card.
      */}
      <span
        className={`fi fi-${code}`}
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-9999px",
          top: "-9999px",
          width: "1px",
          height: "1px",
          opacity: 0,
          pointerEvents: "none",
        }}
      />

      {fullyRevealed ? (
        <div
          className={`${styles.flagFrame} ${styles.flagFrameRevealed} fi fi-${code}`}
          role="img"
          aria-label={
            revealedName
              ? `National flag of ${revealedName}`
              : "Revealed country flag"
          }
        />
      ) : (
        <div
          className={styles.flagFrame}
          role="img"
          aria-label={`Mystery country flag with ${revealedTiles.length} of 6 parts revealed`}
        >
          <div className={styles.flagTileGrid}>
            {Array.from({ length: TOTAL_TILES }, (_, i) => {
              const isOpen = revealedSet.has(i);
              const col = i % COLS;
              const row = Math.floor(i / COLS);
              const posX = col === 0 ? "0%" : col === 1 ? "50%" : "100%";
              const posY = row === 0 ? "0%" : "100%";

              return (
                <div
                  key={i}
                  className={`${styles.flagTile} ${
                    isOpen ? styles.flagTileOpen : styles.flagTileCovered
                  }`}
                >
                  {isOpen ? (
                    <span
                      className={`${styles.flagSlice} fi fi-${code}`}
                      style={{
                        backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
                        backgroundPosition: `${posX} ${posY}`,
                      }}
                      aria-hidden="true"
                    />
                  ) : (
                    <span className={styles.flagTileMark} aria-hidden="true">
                      ?
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!fullyRevealed && (
        <div className={styles.silhouetteMeta}>
          <span className={styles.flagTileCaption}>
            {revealedTiles.length} / {TOTAL_TILES} parts revealed
          </span>
          {regionHint && (
            <button
              type="button"
              className={styles.hintToggleBtn}
              aria-expanded={hintOpen}
              onClick={() => {
                const next = !hintOpen;
                setHintOpen(next);
                if (next) onHintReveal?.();
              }}
            >
              <Lightbulb size={14} aria-hidden="true" />
              {hintOpen ? "Hide hint" : "Show hint"}
            </button>
          )}
        </div>
      )}

      {hintOpen && regionHint && !fullyRevealed && (
        <p className={styles.hintText} role="status">
          Hint: Located in <strong>{regionHint}</strong>.
        </p>
      )}
    </div>
  );
}
