import { useId } from "react";
import { checkDoorway } from "./engine";
import type { DoorwayInput } from "./types";
import { displayCm } from "./workflow";
/** Straight widths only. Every segment shares the same linear scale. */
export function DoorwayWidthDiagram({ input }: { input: DoorwayInput }) {
  const uid = useId().replace(/:/g, ""),
    r = checkDoorway(input);
  if (r.required === null) return null;
  const available = input.doorwayWidth!,
    transport = input.transportWidth!,
    extra = input.extra ?? 0,
    max = Math.max(available, r.required, 1),
    scale = 260 / max,
    x = 35;
  const arrow = (y: number, width: number, label: string, color: string) => (
    <g>
      <path
        d={`M${x} ${y}h${width * scale}`}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        markerStart={`url(#${uid})`}
        markerEnd={`url(#${uid})`}
      />
      <text
        x={x + (width * scale) / 2}
        y={y - 9}
        textAnchor="middle"
        fill={color}
      >
        {label}
      </text>
    </g>
  );
  return (
    <figure className="doorway-straight-diagram">
      <svg
        viewBox="0 0 330 290"
        role="img"
        aria-label={`Available ${displayCm(available)} cm; transport ${displayCm(transport)} cm; extra ${displayCm(extra)} cm; required ${displayCm(r.required)} cm`}
      >
        <defs>
          <marker
            id={uid}
            viewBox="0 0 8 8"
            refX="4"
            refY="4"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M7 1 1 4 7 7" fill="none" stroke="context-stroke" />
          </marker>
        </defs>
        <rect
          x={x}
          y="65"
          width={available * scale}
          height="110"
          fill="var(--seafoam)"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <rect
          x={x}
          y="90"
          width={transport * scale}
          height="60"
          fill="var(--sand)"
          stroke="var(--ink)"
        />
        <rect
          x={x + transport * scale}
          y="90"
          width={extra * scale}
          height="60"
          fill="var(--peach)"
          stroke="var(--error)"
          strokeDasharray="3 3"
        />
        {arrow(
          48,
          available,
          `${displayCm(available)} cm available`,
          "var(--accent)",
        )}
        {arrow(
          204,
          transport,
          `${displayCm(transport)} cm transport`,
          "var(--ink)",
        )}
        {arrow(
          254,
          r.required,
          `${displayCm(r.required)} cm required`,
          "var(--error)",
        )}
        <text x="165" y="279" textAnchor="middle">
          Transport + {displayCm(extra)} cm extra allowance
        </text>
      </svg>
      <figcaption>Schematic straight-width comparison only.</figcaption>
    </figure>
  );
}
