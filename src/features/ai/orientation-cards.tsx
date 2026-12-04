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
  doorway,
}: {
  options: AIResults["recommend-layout"]["options"];
  m: SpatialMeasurements;
  category: string;
  onApply?: (o: "original" | "rotated") => void;
  manual?: boolean;
  doorway?: { state: string; remaining: number | null };
}) {
  const [preview, setPreview] = useState("");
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
          <article
            className={`orientation-option rounded-control border border-border p-4 ${preview === o.orientation ? "orientation-preview" : ""}`}
            key={i}
          >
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
            {r && (
              <SpatialDiagram compact m={measurement} r={r} id={category} />
            )}
            {o.recommendation && (
              <p className="mt-2 text-small">{o.recommendation}</p>
            )}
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
                {(r.unusedWidth < 0 || r.unusedDepth < 0) && (
                  <p className="font-semibold text-error">
                    {r.unusedWidth < 0
                      ? `${Number((-r.unusedWidth).toFixed(2))} cm width shortfall`
                      : ""}
                    {r.unusedWidth < 0 && r.unusedDepth < 0 ? " · " : ""}
                    {r.unusedDepth < 0
                      ? `${Number((-r.unusedDepth).toFixed(2))} cm depth shortfall`
                      : ""}
                  </p>
                )}
                <p>
                  Unused total width: {r.unusedWidth} cm · Unused total depth:{" "}
                  {r.unusedDepth} cm
                </p>
              </div>
            ) : (
              <p className="safety-note my-3">
                {o.orientation === "qualitative"
                  ? "No calculated geometry for this qualitative suggestion. Confirm furniture locations and measurements first."
                  : "Measurements required: confirm physical dimensions, floor width/depth and review selected allowances."}
              </p>
            )}
            {doorway && doorway.remaining !== null && (
              <p className="text-caption text-muted">
                Doorway: {doorway.state}
                {doorway.remaining < 0
                  ? ` · ${-doorway.remaining} cm shortfall`
                  : ""}
                . Changing floor orientation does not change the transport-width
                check.
              </p>
            )}
            {o.benefits.length + o.tradeoffs.length + o.measure.length > 0 && (
              <details>
                <summary className="min-h-11 cursor-pointer text-small font-semibold">
                  Further considerations
                </summary>
                <Lines
                  title="Considerations"
                  items={[...o.benefits, ...o.tradeoffs, ...o.measure]}
                />
              </details>
            )}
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
                  <p role="status" className="text-caption text-accent">
                    Preview selected. Your form and saved plan have not changed.
                  </p>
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
