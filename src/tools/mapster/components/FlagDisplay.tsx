"use client";

import React from "react";
import styles from "../Mapster.module.css";

type Props = {
  iso2: string;
  revealedName?: string;
  /** Indices (0..5) of the 3x2 grid tiles that are currently revealed */
  revealedTiles: number[];
  /** When true, show the complete flag with no grid overlay */
  fullyRevealed: boolean;
};

const TOTAL_TILES = 6;
const COLS = 3;
const ROWS = 2;

export function FlagDisplay({
  iso2,
  revealedName,
  revealedTiles,
  fullyRevealed,
}: Props) {
  const revealedSet = new Set(revealedTiles);
  const code = iso2.toLowerCase();

  return (
    <div className={styles.flagStage}>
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
              // Map slice cleanly across the 3x2 grid (0%, 50%, 100% X; 0%, 100% Y)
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
        <span className={styles.flagTileCaption}>
          {revealedTiles.length} / {TOTAL_TILES} parts revealed
        </span>
      )}
    </div>
  );
}
