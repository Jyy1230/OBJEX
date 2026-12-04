"use client";
import { findEquipment } from "../planning/catalogue";
import { useId } from "react";
import type { assessPlanning } from "./engine";
import type { SpatialMeasurements, DoorwayInput } from "./types";
import { checkDoorway } from "./engine";
export function SpatialDiagram({
  m,
  r,
  id,
  compact = false,
}: {
  m: SpatialMeasurements;
  r: ReturnType<typeof assessPlanning>;
  id: string;
  compact?: boolean;
}) {
  const kind = (findEquipment(id)?.category ?? id).toLowerCase();
  const uid = useId().replace(/:/g, "");
  const { width: w, depth: d, values: v } = r;
  const rw = m.roomWidth!,
    rd = m.roomDepth!;
  const x = (rw - r.requiredWidth) / 2 + v.left,
    y = (rd - r.requiredDepth) / 2 + v.rear;
  const minX = Math.min(0, x - v.left),
    minY = Math.min(0, y - v.rear),
    maxX = Math.max(rw, x + w + v.right),
    maxY = Math.max(rd, y + d + v.front);
  const span = Math.max(maxX - minX, maxY - minY),
    pad = span * 0.18,
    font = span * 0.04,
    stroke = span * 0.004;
  const color = (purpose: string) =>
    purpose === "Caregiver access"
      ? "var(--seafoam)"
      : purpose === "Patient transfer area"
        ? "var(--sand)"
        : "var(--peach)";
  const zones = [
    {
      side: "left",
      x: x - v.left,
      y: y - v.rear,
      w: v.left,
      h: d + v.front + v.rear,
    },
    {
      side: "right",
      x: x + w,
      y: y - v.rear,
      w: v.right,
      h: d + v.front + v.rear,
    },
    { side: "rear", x, y: y - v.rear, w, h: v.rear },
    { side: "front", x, y: y + d, w, h: v.front },
  ] as const;
  return (
    <figure>
      <svg
        className="my-4 h-80 w-full"
        viewBox={`${minX - pad} ${minY - pad} ${maxX - minX + 2 * pad} ${maxY - minY + 2 * pad}`}
        role="img"
        aria-label={`Floor ${rw} by ${rd} cm; equipment ${w} by ${d} cm; required ${r.requiredWidth} by ${r.requiredDepth} cm; ${r.orientation} orientation`}
      >
        <defs>
          <pattern
            id={`${uid}grid`}
            width={span / 12}
            height={span / 12}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${span / 12} 0 H0 V${span / 12}`}
              fill="none"
              stroke="var(--border)"
              strokeWidth={stroke * 0.5}
            />
          </pattern>
          <marker
            id={`${uid}arrow`}
            viewBox="0 0 6 6"
            refX="3"
            refY="3"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0 0 6 3 0 6" fill="none" stroke="var(--muted)" />
          </marker>
        </defs>
        <rect
          width={rw}
          height={rd}
          fill={`url(#${uid}grid)`}
          stroke="var(--muted)"
          strokeWidth={stroke}
        />
        <g
          className="footprint-shape"
          key={`${w}:${d}:${rw}:${rd}:${JSON.stringify(v)}`}
        >
          {zones.map((z) => (
            <rect
              key={z.side}
              data-zone={z.side}
              x={z.x}
              y={z.y}
              width={z.w}
              height={z.h}
              fill={color(r.mapped[z.side]?.purpose)}
              fillOpacity=".7"
              stroke="var(--muted)"
              strokeWidth={stroke * 0.5}
            />
          ))}
          <rect
            data-required
            x={x - v.left}
            y={y - v.rear}
            width={r.requiredWidth}
            height={r.requiredDepth}
            fill="none"
            stroke={
              r.unusedWidth < 0 || r.unusedDepth < 0
                ? "var(--error)"
                : "var(--accent)"
            }
            strokeDasharray={`${stroke * 4} ${stroke * 2}`}
            strokeWidth={stroke}
          />
          <rect
            data-footprint
            x={x}
            y={y}
            width={w}
            height={d}
            fill="var(--accent)"
            fillOpacity=".85"
            stroke={r.footprintFits ? "var(--accent)" : "var(--error)"}
            strokeWidth={stroke * 1.5}
          />
          <svg
            x={x}
            y={y}
            width={w}
            height={d}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <g
              fill="none"
              stroke="var(--background)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform={
                (kind.includes("bed") ? w > d : r.orientation === "rotated")
                  ? "rotate(90 50 50)"
                  : undefined
              }
            >
              {kind.includes("bed") ? (
                <>
                  <rect x="18" y="10" width="64" height="80" rx="5" />
                  <rect x="25" y="17" width="50" height="18" rx="3" />
                  <path d="M12 15v70m76-70v70" />
                </>
              ) : kind.includes("wheel") ? (
                <>
                  <rect x="30" y="22" width="40" height="48" rx="4" />
                  <path d="M17 28v48m66-48v48M37 70v15H25m38-15v15h12" />
                </>
              ) : kind.includes("walk") ? (
                <>
                  <path d="M20 16v70m60-70v70M20 22h60M20 65h60" />
                  <circle cx="20" cy="87" r="3" />
                  <circle cx="80" cy="87" r="3" />
                </>
              ) : kind.includes("commode") ? (
                <>
                  <rect x="25" y="15" width="50" height="70" rx="6" />
                  <ellipse cx="50" cy="53" rx="17" ry="22" />
                  <path d="M14 28v44m72-44v44" />
                </>
              ) : (
                <rect x="20" y="20" width="60" height="60" rx="4" />
              )}
            </g>
          </svg>
        </g>
        <g
          stroke="var(--muted)"
          strokeWidth={stroke * 0.7}
          markerStart={`url(#${uid}arrow)`}
          markerEnd={`url(#${uid}arrow)`}
        >
          <line x1="0" y1={minY - pad * 0.4} x2={rw} y2={minY - pad * 0.4} />
          <line x1={maxX + pad * 0.4} y1="0" x2={maxX + pad * 0.4} y2={rd} />
          <line
            x1={x - v.left}
            y1={maxY + pad * 0.4}
            x2={x + w + v.right}
            y2={maxY + pad * 0.4}
          />
          <line
            x1={minX - pad * 0.4}
            y1={y - v.rear}
            x2={minX - pad * 0.4}
            y2={y + d + v.front}
          />
        </g>
        <g fontSize={font} textAnchor="middle" fill="var(--foreground)">
          <text x={rw / 2} y={minY - pad * 0.65}>
            Floor width {rw} cm
          </text>
          <text
            transform={`translate(${maxX + pad * 0.75},${rd / 2}) rotate(90)`}
          >
            Floor depth {rd} cm
          </text>
          <text x={x - v.left + r.requiredWidth / 2} y={maxY + pad * 0.75}>
            Required {r.requiredWidth} cm
          </text>
          <text
            transform={`translate(${minX - pad * 0.75},${y - v.rear + r.requiredDepth / 2}) rotate(-90)`}
          >
            Required {r.requiredDepth} cm
          </text>
        </g>
      </svg>
      {compact && (
        <div className="spatial-legend">
          <span>□ Available room</span>
          <span>┄ Required area</span>
          <span>■ Equipment footprint</span>
        </div>
      )}
      <figcaption className="text-caption text-muted">
        {compact ? (
          <details className="diagram-notes">
            <summary className="min-h-11 cursor-pointer font-medium">
              Diagram key & limitations
            </summary>
            <p>
              Equipment: {w} × {d} cm · Required: {r.requiredWidth} ×{" "}
              {r.requiredDepth} cm
            </p>
            <p className="mt-2">
              Teal: equipment · Seafoam: caregiver · Sand: transfer · Peach:
              walking/custom · Red outline: overflow
            </p>
            <p className="mt-1">
              {r.orientation === "rotated"
                ? "Rotated 90° clockwise"
                : "Original orientation"}{" "}
              · Symbols are schematic. Not an automatic scan or safety
              assessment.
            </p>
          </details>
        ) : (
          <>
            <p>
              Equipment: {w} × {d} cm · Required: {r.requiredWidth} ×{" "}
              {r.requiredDepth} cm
            </p>
            <p className="mt-2">
              Teal: equipment · Seafoam: caregiver · Sand: transfer · Peach:
              walking/custom · Red outline: overflow
            </p>
            <p className="mt-1">
              {r.orientation === "rotated"
                ? "Rotated 90° clockwise"
                : "Original orientation"}{" "}
              · Symbols are schematic. Not an automatic scan or safety
              assessment.
            </p>
          </>
        )}
      </figcaption>
    </figure>
  );
}
export function DoorwayDiagram({ input }: { input: DoorwayInput }) {
  const r = checkDoorway(input);
  if (r.required === null) return null;
  const w = input.doorwayWidth!,
    ew = input.transportWidth!,
    span = Math.max(w, r.required),
    pad = span * 0.2,
    font = span * 0.045;
  return (
    <figure className="my-4">
      <svg
        key={`${w}:${ew}:${r.required}`}
        viewBox={`${-pad} ${-pad} ${span + 2 * pad} ${span * 0.7}`}
        className="footprint-shape h-44 w-full"
        role="img"
        aria-label={`Doorway ${w} cm; transport width ${ew} cm; required width ${r.required} cm`}
      >
        <path
          d={`M${-pad} 0H0V${span * 0.3}M${w} ${span * 0.3}V0H${span + pad}`}
          stroke="var(--muted)"
          strokeWidth={span * 0.02}
          fill="none"
        />
        <rect
          x={(w - r.required) / 2}
          y={span * 0.1}
          width={r.required}
          height={span * 0.28}
          fill="var(--peach)"
          stroke={r.remaining! < 0 ? "var(--error)" : "var(--accent)"}
          strokeDasharray="4 3"
          strokeWidth={span * 0.004}
        />
        <rect
          x={(w - ew) / 2}
          y={span * 0.12}
          width={ew}
          height={span * 0.24}
          fill="var(--seafoam)"
          stroke="var(--accent)"
          strokeWidth={span * 0.004}
        />
        <path
          d={`M0 ${-pad * 0.3}H${w}M0 ${-pad * 0.5}V0M${w} ${-pad * 0.5}V0`}
          stroke="var(--muted)"
          fill="none"
          strokeWidth={span * 0.004}
        />
        <text x={w / 2} y={-pad * 0.55} textAnchor="middle" fontSize={font}>
          Doorway {w} cm
        </text>
      </svg>
      <figcaption className="text-caption text-muted">
        Equipment {ew} cm · Required {r.required} cm. Straight-width
        illustration only.
      </figcaption>
    </figure>
  );
}
