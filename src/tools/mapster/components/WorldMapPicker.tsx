"use client";

import React, { useMemo, useRef, useState } from "react";
import { geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Geometry } from "geojson";
import { Minus, Plus, RotateCcw } from "lucide-react";
import worldData from "world-atlas/countries-50m.json";
import styles from "../Mapster.module.css";

type Props = {
  targetIsoNumeric: string;
  targetName: string;
  answered: boolean;
  selectedIsoNumeric: string | null;
  onSelectCountry: (isoNumeric: string) => void;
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

const BASE_W = 760;
const BASE_H = 400;
const MIN_ZOOM = 1;
const MAX_ZOOM = 10;

export function WorldMapPicker({
  targetIsoNumeric,
  targetName,
  answered,
  selectedIsoNumeric,
  onSelectCountry,
}: Props) {
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: BASE_W / 2, y: BASE_H / 2 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startCx: number;
    startCy: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startCx: BASE_W / 2,
    startCy: BASE_H / 2,
  });
  const svgRef = useRef<SVGSVGElement | null>(null);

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
        [BASE_W - 10, BASE_H - 10],
      ],
      fc
    );
    const pathGen = geoPath(projection);

    const computed = (fc.features as CountryGeoFeature[])
      .map((f) => {
        const iso = normalizeIso(f.id);
        const d = pathGen(f as unknown as GeoPermissibleObjects) || "";
        return { iso, d };
      })
      .filter((item) => Boolean(item.d));

    return { paths: computed };
  }, []);

  const clampCenter = (cx: number, cy: number, z: number) => {
    const vw = BASE_W / z;
    const vh = BASE_H / z;
    const minX = vw / 2;
    const maxX = BASE_W - vw / 2;
    const minY = vh / 2;
    const maxY = BASE_H - vh / 2;
    return {
      x: Math.min(maxX, Math.max(minX, cx)),
      y: Math.min(maxY, Math.max(minY, cy)),
    };
  };

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
    setZoom(clamped);
    setCenter((prev) => clampCenter(prev.x, prev.y, clamped));
  };

  const handleReset = () => {
    setZoom(1);
    setCenter({ x: BASE_W / 2, y: BASE_H / 2 });
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.35 : 0.74;
    applyZoom(zoom * factor);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startCx: center.x,
      startCy: center.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dxPx = e.clientX - dragRef.current.startX;
    const dyPx = e.clientY - dragRef.current.startY;
    if (Math.abs(dxPx) > 4 || Math.abs(dyPx) > 4) {
      dragRef.current.moved = true;
    }
    const vw = BASE_W / zoom;
    const vh = BASE_H / zoom;
    const dx = (dxPx / rect.width) * vw;
    const dy = (dyPx / rect.height) * vh;
    setCenter(
      clampCenter(dragRef.current.startCx - dx, dragRef.current.startCy - dy, zoom)
    );
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const vw = BASE_W / zoom;
  const vh = BASE_H / zoom;
  const vbX = center.x - vw / 2;
  const vbY = center.y - vh / 2;

  return (
    <div className={styles.worldMapWrap}>
      <div className={styles.worldMapBar}>
        <span>
          {answered
            ? `Highlighted: ${targetName}`
            : `Click ${targetName} on the map (drag to pan, scroll or use +/− to zoom)`}
        </span>
        <div className={styles.mapZoomControls} role="group" aria-label="Map zoom">
          <button
            type="button"
            className={styles.mapZoomBtn}
            onClick={() => applyZoom(zoom * 1.4)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            title="Zoom in"
          >
            <Plus size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.mapZoomBtn}
            onClick={() => applyZoom(zoom / 1.4)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            title="Zoom out"
          >
            <Minus size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.mapZoomBtn}
            onClick={handleReset}
            disabled={zoom === 1}
            aria-label="Reset zoom"
            title="Reset zoom"
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`}
        className={styles.worldMapSvg}
        role="group"
        aria-label={`Zoomable world map. Select ${targetName}.`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <rect x="0" y="0" width={BASE_W} height={BASE_H} fill="#dceff4" />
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
              vectorEffect="non-scaling-stroke"
              className={
                answered ? styles.mapCountryStatic : styles.mapCountryInteractive
              }
              role="button"
              tabIndex={answered ? -1 : 0}
              aria-label={answered && isTarget ? targetName : "Country"}
              onClick={() => {
                if (!answered && !dragRef.current.moved) {
                  onSelectCountry(country.iso);
                }
              }}
              onKeyDown={(e) => {
                if (!answered && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onSelectCountry(country.iso);
                }
              }}
            />
          );
        })}
      </svg>
    </div>
  );
}
