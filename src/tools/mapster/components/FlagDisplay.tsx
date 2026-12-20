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

export function FlagDisplay({
  iso2,
  revealedName,
  revealedTiles,
  fullyRevealed,
}: Props) {
  const revealedSet = new Set(revealedTiles);

  return (
    <div className={styles.flagStage}>
      <div
        className={`${styles.flagFrame} fi fi-${iso2.toLowerCase()}`}
        role="img"
        aria-label={
          revealedName
            ? `National flag of ${revealedName}`
            : `Mystery country flag with ${
                fullyRevealed ? 6 : revealedTiles.length
              } of 6 parts revealed`
        }
      >
        {!fullyRevealed && (
          <div className={styles.flagTileGrid} aria-hidden="true">
            {Array.from({ length: TOTAL_TILES }, (_, i) => {
              const isOpen = revealedSet.has(i);
              return (
                <div
                  key={i}
                  className={`${styles.flagTile} ${
                    isOpen ? styles.flagTileOpen : styles.flagTileCovered
                  }`}
                >
                  {!isOpen && <span className={styles.flagTileMark}>?</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {!fullyRevealed && (
        <span className={styles.flagTileCaption}>
          {revealedTiles.length} / {TOTAL_TILES} parts revealed
        </span>
      )}
    </div>
  );
}
