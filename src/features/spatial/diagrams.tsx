"use client";
import { useId } from "react";
import type { assessPlanning } from "./engine";
import type { SpatialMeasurements, DoorwayInput } from "./types";
import renders from "./top-views.json";
import { DoorwayWidthDiagram } from "./doorway-diagram";
export function SpatialDiagram({
  m,
  r,
  id,
  compact = false,
  scaleSpan,
}: {
  m: SpatialMeasurements;
  r: ReturnType<typeof assessPlanning>;
  id: string;
  compact?: boolean;
  scaleSpan?: number;
}) {
  const uid = useId().replace(/:/g, ""),
    rw = m.roomWidth!,
    rd = m.roomDepth!,
    w = r.width,
    d = r.depth;
  const span = Math.max(rw, rd, w, d, scaleSpan ?? 0),
    scale = 200 / span;
  const x = 170 - (w * scale) / 2,
    y = 135 - (d * scale) / 2,
    rx = 170 - (rw * scale) / 2,
    ry = 135 - (rd * scale) / 2;
  const render = renders[id as keyof typeof renders];
  const mismatch =
    render &&
    (Math.abs(render.width / (m.width ?? 1) - 1) > 0.1 ||
      Math.abs(render.depth / (m.depth ?? 1) - 1) > 0.1);
  return (
    <figure
      className={`simple-spatial-diagram ${compact ? "diagram-compact" : ""}`}
    >
      <div className="diagram-dimensions">
        <span>
          Room width
          <br />
          <strong>{rw} cm</strong>
        </span>
        <span>
          Room length
          <br />
          <strong>{rd} cm</strong>
        </span>
      </div>
      <svg
        viewBox="0 0 340 270"
        role="img"
        aria-label={`Room ${rw} by ${rd} cm; evaluated equipment ${w} by ${d} cm; ${r.footprintFits ? "fits" : "does not fit"}; ${r.orientation === "rotated" ? "turned sideways" : "original position"}`}
      >
        <defs>
          <pattern
            id={uid + "grid"}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M16 0H0V16"
              fill="none"
              stroke="#E4EAE7"
              strokeWidth=".7"
            />
          </pattern>
          <marker
            id={uid + "arrow"}
            viewBox="0 0 8 8"
            refX="4"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path
              d="M7 1 1 4 7 7"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
          </marker>
        </defs>
        <rect
          x={rx}
          y={ry}
          width={rw * scale}
          height={rd * scale}
          fill={`url(#${uid}grid)`}
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <rect
          data-footprint
          x={x}
          y={y}
          width={w * scale}
          height={d * scale}
          fill={r.footprintFits ? "var(--seafoam)" : "var(--peach)"}
          stroke={r.footprintFits ? "var(--accent)" : "var(--error)"}
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        {render ? (
          <image
            href={render.src}
            x={170 - ((r.orientation === "rotated" ? d : w) * scale) / 2}
            y={135 - ((r.orientation === "rotated" ? w : d) * scale) / 2}
            width={(r.orientation === "rotated" ? d : w) * scale}
            height={(r.orientation === "rotated" ? w : d) * scale}
            preserveAspectRatio="xMidYMid meet"
            transform={
              r.orientation === "rotated" ? "rotate(90 170 135)" : undefined
            }
          />
        ) : (
          <g aria-hidden="true">
            <path
              d={`M${x + 4} ${y + 4}h${Math.max(0, w * scale - 8)}v${Math.max(0, d * scale - 8)}h${-Math.max(0, w * scale - 8)}z`}
              fill="none"
              stroke="var(--accent)"
            />
          </g>
        )}
        <g
          stroke="var(--accent)"
          strokeWidth="1.7"
          markerStart={`url(#${uid}arrow)`}
          markerEnd={`url(#${uid}arrow)`}
        >
          <path d={`M${rx} ${Math.min(ry, y) - 15}h${rw * scale}`} />
          <path d={`M${Math.min(rx, x) - 15} ${ry}v${rd * scale}`} />
        </g>
      </svg>
      <div className="diagram-dimensions">
        <span>
          Equipment width
          <br />
          <strong>{w} cm</strong>
        </span>
        <span>
          Equipment length
          <br />
          <strong>{d} cm</strong>
        </span>
      </div>
      <figcaption>
        <p className="diagram-legend">
          <span>Solid: room</span>
          <span>Dashed: equipment footprint</span>
          {!r.footprintFits && <span>Red: overflow</span>}
        </p>
        <p className="text-caption text-muted">
          {render
            ? mismatch
              ? "Approximate model illustration: model and entered sizes differ. The dashed measured footprint is authoritative."
              : "Top-view model illustration; the measured footprint is authoritative."
            : "Schematic footprint — no matching calibrated model."}
        </p>
      </figcaption>
    </figure>
  );
}
/** Retained for historical modules only; the route is no longer an active task. */
export function DoorwayDiagram({ input }: { input: DoorwayInput }) {
  return <DoorwayWidthDiagram input={input} />;
}
