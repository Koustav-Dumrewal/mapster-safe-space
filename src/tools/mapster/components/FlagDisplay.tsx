"use client";

import React from "react";
import styles from "../Mapster.module.css";

type Props = {
  iso2: string;
  revealedName?: string;
};

export function FlagDisplay({ iso2, revealedName }: Props) {
  return (
    <div className={styles.flagStage}>
      <div
        className={`${styles.flagFrame} fi fi-${iso2.toLowerCase()}`}
        role="img"
        aria-label={
          revealedName
            ? `National flag of ${revealedName}`
            : "Mystery country flag to identify"
        }
      />
      {/* Use standard 4:3 flag class so proportions match real flags cleanly */}
      <span className={styles.visuallyHidden}>
        {revealedName ? revealedName : "Mystery flag"}
      </span>
    </div>
  );
}
