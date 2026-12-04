"use client";
import { useState } from "react";
import { safePlanning } from "../spatial/engine";
import { SpatialDiagram } from "../spatial/diagrams";
import type { SpatialMeasurements } from "../spatial/types";
import type { AIResults } from "./contracts";
import { Lines } from "./shared";

export function OrientationCards({
  options,
  m,
  category,
  onApply,
  manual = false,
}: {
  options: AIResults["recommend-layout"]["options"];
  m: SpatialMeasurements;
  category: string;
  onApply?: (o: "original" | "rotated") => void;
  manual?: boolean;
}) {
  const [preview, setPreview] = useState("original");
  return (
    <div className="grid gap-3">
      {options.map((o, i) => {
        const measurement = {
          ...m,
          orientation:
            o.orientation === "qualitative"
              ? ("original" as const)
              : o.orientation,
        };
        const r =
          o.orientation === "qualitative" ? null : safePlanning(measurement);
        return (
          <article className="rounded-control border border-border p-3" key={i}>
            <p className="text-caption text-accent">
              {manual
                ? "Manual calculation · No AI output"
                : o.orientation === "qualitative"
                  ? "Qualitative AI suggestion · Further measurements required"
                  : "Calculated orientation + AI commentary"}
            </p>
            <h3 className="font-semibold">{o.title}</h3>
            <p className="text-caption text-muted">
              Supported orientation:{" "}
              {o.orientation === "original"
                ? "Original (0°)"
                : o.orientation === "rotated"
                  ? "Clockwise 90°"
                  : "Qualitative only"}
            </p>
            <p className="mt-2 text-small">{o.recommendation}</p>
            {r ? (
              <div className="safety-note !block my-3 space-y-1 text-small">
                <p>
                  Calculated footprint:{" "}
                  {r.footprintFits ? "Fits" : "Does not fit"}
                </p>
                <p>
                  Calculated access allowances:{" "}
                  {r.advanced
                    ? r.reviewed
                      ? r.allowanceFits
                        ? "Fit"
                        : "Do not fit"
                      : "Review required"
                    : "Not requested"}
                </p>
                <p>
                  Required: {r.requiredWidth} × {r.requiredDepth} cm
                </p>
                <p>
                  Additional width: {Math.max(0, -r.unusedWidth)} cm ·
                  Additional depth: {Math.max(0, -r.unusedDepth)} cm
                </p>
              </div>
            ) : (
              <p className="safety-note my-3">
                {o.orientation === "qualitative"
                  ? "No calculated geometry for this qualitative suggestion. Confirm furniture locations and measurements first."
                  : "Measurements required: confirm physical dimensions, floor width/depth and review selected allowances."}
              </p>
            )}
            <Lines title="Benefits" items={o.benefits} />
            <Lines title="Trade-offs" items={o.tradeoffs} />
            <Lines title="Missing measurements / review" items={o.measure} />
            {r && (
              <>
                <button
                  className="secondary"
                  type="button"
                  onClick={() => setPreview(o.orientation)}
                >
                  Preview this orientation
                </button>
                {preview === o.orientation && (
                  <SpatialDiagram m={measurement} r={r} id={category} />
                )}
                <button
                  className="secondary mt-3"
                  type="button"
                  disabled={!onApply}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Apply this orientation to your current form? Your allowances and physical dimensions will stay unchanged. Save the space check to persist it.",
                      )
                    )
                      onApply?.(o.orientation as "original" | "rotated");
                  }}
                >
                  Apply orientation
                </button>
              </>
            )}
          </article>
        );
      })}
    </div>
  );
}
