"use client";

import React, { useMemo } from "react";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Geometry } from "geojson";
import worldData from "world-atlas/countries-110m.json";
import styles from "../Mapster.module.css";

type Props = {
  isoNumericIds: string[];
  labels: string[];
  correctAnswer: string;
  selectedAnswer: string | null;
  answered: boolean;
  onSelect: (label: string) => void;
};

function normalizeIso(id: string | number | undefined): string {
  if (id === undefined || id === null) return "";
  return String(id).padStart(3, "0");
}

export function CountryShapeOptions({
  isoNumericIds,
  labels,
  correctAnswer,
  selectedAnswer,
  answered,
  onSelect,
}: Props) {
  const shapes = useMemo(() => {
    const topo = worldData as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
    }>;
    const fc = feature(
      topo,
      topo.objects.countries
    ) as unknown as FeatureCollection<Geometry, { name?: string }>;

    const byIso = new Map<string, typeof fc.features[number]>();
    for (const f of fc.features) {
      byIso.set(normalizeIso(f.id), f);
    }

    return isoNumericIds.map((iso, index) => {
      const f = byIso.get(iso);
      let d = "";
      if (f) {
        const projection = geoMercator().fitExtent(
          [
            [12, 12],
            [108, 108],
          ],
          f as unknown as GeoPermissibleObjects
        );
        const pathGen = geoPath(projection);
        d = pathGen(f as unknown as GeoPermissibleObjects) || "";
      }
      return { iso, label: labels[index] ?? iso, d };
    });
  }, [isoNumericIds, labels]);

  return (
    <div className={styles.shapeOptionGrid}>
      {shapes.map((item, idx) => {
        const isCorrect = item.label === correctAnswer;
        const isSelected = item.label === selectedAnswer;

        let stateClass = "";
        if (answered) {
          if (isCorrect) stateClass = styles.optionCorrect;
          else if (isSelected) stateClass = styles.optionWrong;
        }

        return (
          <button
            key={`${item.iso}-${idx}`}
            type="button"
            disabled={answered}
            onClick={() => onSelect(item.label)}
            className={`${styles.shapeOptionBtn} ${stateClass}`}
            aria-label={`Option ${idx + 1}`}
          >
            <svg viewBox="0 0 120 120" className={styles.shapeThumbSvg}>
              {item.d ? (
                <path
                  d={item.d}
                  fill="currentColor"
                  stroke="rgba(255,254,250,0.4)"
                  strokeWidth="1"
                />
              ) : (
                <circle cx="60" cy="60" r="24" fill="currentColor" opacity="0.2" />
              )}
            </svg>
            <span className={styles.shapeOptionTag}>
              {answered ? item.label : `Option ${String.fromCharCode(65 + idx)}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
