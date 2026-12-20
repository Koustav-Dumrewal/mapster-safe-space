"use client";

import React, { useMemo, useState } from "react";
import { geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Geometry } from "geojson";
import worldData from "world-atlas/countries-110m.json";
import { COUNTRIES } from "../countriesData";
import styles from "../Mapster.module.css";

type Props = {
  targetIsoNumeric: string;
  targetName: string;
  answered: boolean;
  selectedIsoNumeric: string | null;
  onSelectCountry: (isoNumeric: string, label: string) => void;
};

type CountryGeoFeature = {
  id?: string | number;
  properties?: { name?: string };
  geometry: Geometry;
  type: "Feature";
};

function normalizeIso(id: string | number | undefined): string {
  if (id === undefined || id === null) return "";
  return String(id).padStart(3, "0");
}

const KNOWN_NAME_BY_ISO = new Map(
  COUNTRIES.map((c) => [c.isoNumeric, c.name])
);

export function WorldMapPicker({
  targetIsoNumeric,
  targetName,
  answered,
  selectedIsoNumeric,
  onSelectCountry,
}: Props) {
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const { paths } = useMemo(() => {
    const topo = worldData as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
    }>;
    const fc = feature(
      topo,
      topo.objects.countries
    ) as unknown as FeatureCollection<Geometry, { name?: string }>;

    const projection = geoNaturalEarth1().fitExtent(
      [
        [10, 10],
        [750, 390],
      ],
      fc
    );
    const pathGen = geoPath(projection);

    const computed = (fc.features as CountryGeoFeature[])
      .map((f) => {
        const iso = normalizeIso(f.id);
        const name =
          KNOWN_NAME_BY_ISO.get(iso) ||
          f.properties?.name ||
          "Country";
        const d = pathGen(f as unknown as GeoPermissibleObjects) || "";
        return { iso, name, d };
      })
      .filter((item) => Boolean(item.d));

    return { paths: computed };
  }, []);

  return (
    <div className={styles.worldMapWrap}>
      <div className={styles.worldMapBar}>
        <span>
          {answered
            ? `Highlighted: ${targetName}`
            : hoveredName
            ? `Hovering: ${hoveredName}`
            : `Tap or click ${targetName} on the map`}
        </span>
      </div>
      <svg
        viewBox="0 0 760 400"
        className={styles.worldMapSvg}
        role="group"
        aria-label={`Interactive world map. Select ${targetName}.`}
      >
        <rect x="0" y="0" width="760" height="400" rx="14" fill="#dceff4" />
        {paths.map((country, idx) => {
          const isTarget = country.iso === targetIsoNumeric;
          const isSelected =
            selectedIsoNumeric !== null &&
            country.iso === selectedIsoNumeric;

          let fill = "#fffefa";
          let stroke = "rgba(54, 82, 73, 0.35)";
          let strokeWidth = 0.7;

          if (answered) {
            if (isTarget) {
              fill = "#276546";
              stroke = "#17463c";
              strokeWidth = 1.4;
            } else if (isSelected && !isTarget) {
              fill = "#9b3f45";
              stroke = "#6e292e";
              strokeWidth = 1.2;
            }
          }

          return (
            <path
              key={`${country.iso}-${idx}`}
              d={country.d}
              fill={fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
              className={
                answered ? styles.mapCountryStatic : styles.mapCountryInteractive
              }
              role="button"
              tabIndex={answered ? -1 : 0}
              aria-label={country.name}
              onMouseEnter={() => setHoveredName(country.name)}
              onMouseLeave={() => setHoveredName(null)}
              onClick={() => {
                if (!answered) {
                  onSelectCountry(country.iso, country.name);
                }
              }}
              onKeyDown={(e) => {
                if (!answered && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onSelectCountry(country.iso, country.name);
                }
              }}
            >
              <title>{country.name}</title>
            </path>
          );
        })}
      </svg>
    </div>
  );
}
