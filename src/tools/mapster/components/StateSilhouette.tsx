"use client";

import React from "react";
import styles from "../Mapster.module.css";

type Props = {
  shapePath: string;
  isUnionTerritory?: boolean;
  revealedName?: string;
  regionHint?: string;
};

export function StateSilhouette({
  shapePath,
  isUnionTerritory,
  revealedName,
  regionHint,
}: Props) {
  return (
    <div className={styles.silhouetteStage}>
      <svg
        viewBox="0 0 240 240"
        className={styles.silhouetteSvg}
        role="img"
        aria-label={
          revealedName
            ? `Boundary silhouette of ${revealedName}`
            : `Mystery Indian ${isUnionTerritory ? "union territory" : "state"} boundary`
        }
      >
        <defs>
          <pattern
            id="mapsterGrid"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(49, 92, 72, 0.08)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="240" height="240" rx="16" fill="url(#mapsterGrid)" />
        <path
          d={shapePath}
          fill="#315c48"
          stroke="#17463c"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          className={styles.silhouettePath}
        />
      </svg>
      <div className={styles.silhouetteMeta}>
        <span className={styles.subtleBadge}>
          {isUnionTerritory ? "Union Territory" : "Indian State"}
        </span>
        {regionHint && !revealedName && (
          <span className={styles.subtleBadge}>Hint: {regionHint} India</span>
        )}
      </div>
    </div>
  );
}
