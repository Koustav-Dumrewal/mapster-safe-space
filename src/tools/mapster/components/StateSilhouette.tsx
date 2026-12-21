"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import indiaMap from "@svg-maps/india";
import styles from "../Mapster.module.css";

type SvgMapLocation = {
  id: string;
  name: string;
  path: string;
};

type SvgMapData = {
  viewBox: string;
  locations: SvgMapLocation[];
};

const INDIA_DATA = indiaMap as unknown as SvgMapData;
const PATH_BY_ID = new Map(INDIA_DATA.locations.map((loc) => [loc.id, loc.path]));

type Props = {
  /** One or more @svg-maps/india location IDs (e.g. "rj" or "dn+dd") */
  mapId: string;
  isUnionTerritory?: boolean;
  revealedName?: string;
  regionHint?: string;
  onHintReveal?: () => void;
};

export function StateSilhouette({
  mapId,
  isUnionTerritory,
  revealedName,
  regionHint,
  onHintReveal,
}: Props) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [fitViewBox, setFitViewBox] = useState<string>("0 0 612 696");
  const [hintOpen, setHintOpen] = useState(false);

  const combinedPath = useMemo(() => {
    setHintOpen(false);
    const ids = mapId.split("+").map((s) => s.trim().toLowerCase());
    return ids
      .map((id) => PATH_BY_ID.get(id) ?? "")
      .filter(Boolean)
      .join(" ");
  }, [mapId]);

  useLayoutEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    try {
      const box = el.getBBox();
      if (box.width > 0 && box.height > 0) {
        const pad = Math.max(box.width, box.height) * 0.16;
        const size = Math.max(box.width, box.height) + pad * 2;
        const cx = box.x + box.width / 2;
        const cy = box.y + box.height / 2;
        setFitViewBox(
          `${(cx - size / 2).toFixed(2)} ${(cy - size / 2).toFixed(2)} ${size.toFixed(2)} ${size.toFixed(2)}`
        );
      }
    } catch {
      setFitViewBox("0 0 612 696");
    }
  }, [combinedPath]);

  return (
    <div className={styles.silhouetteStage}>
      <svg
        viewBox={fitViewBox}
        preserveAspectRatio="xMidYMid meet"
        className={styles.silhouetteSvg}
        role="img"
        aria-label={
          revealedName
            ? `Real map boundary of ${revealedName}`
            : `Mystery Indian ${isUnionTerritory ? "union territory" : "state"} boundary`
        }
      >
        <path
          ref={pathRef}
          d={combinedPath}
          fill="#315c48"
          stroke="#17463c"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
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
            {hintOpen ? `Hide hint` : `Show hint`}
          </button>
        )}
      </div>

      {hintOpen && regionHint && !revealedName && (
        <p className={styles.hintText} role="status">
          Hint: Located in <strong>{regionHint} India</strong>.
        </p>
      )}
    </div>
  );
}
