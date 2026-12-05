"use client";
import { orientationPreview, spaceSentence } from "../spatial/footprint";
import { SpatialDiagram } from "../spatial/diagrams";
import type { SpatialMeasurements } from "../spatial/types";
import type { AIResults } from "./contracts";
import { Lines } from "./shared";
export function OrientationCards({
  options,
  m,
  category,
  manual = false,
}: {
  options: AIResults["recommend-layout"]["options"];
  m: SpatialMeasurements;
  category: string;
  onApply?: (o: "original" | "rotated") => void;
  manual?: boolean;
  doorway?: { state: string; remaining: number | null };
}) {
  return (
    <div className="grid gap-3">
      {options.map((o, i) => {
        const r =
          o.orientation === "qualitative"
            ? null
            : orientationPreview({ ...m, orientation: o.orientation });
        return (
          <article className="orientation-option panel" key={i}>
            <p className="text-caption">
              {manual
                ? "Calculated layout · No AI output"
                : "Calculated layout with AI commentary"}
            </p>
            <h3 className="font-semibold">
              {o.orientation === "original"
                ? "Original position"
                : o.orientation === "rotated"
                  ? "Turned sideways"
                  : o.title}
            </h3>
            {r ? (
              <>
                <strong
                  className={`fit-badge ${r.footprintFits ? "fit-yes" : "fit-no"}`}
                >
                  {r.footprintFits ? "Fits" : "Does not fit"}
                </strong>
                <SpatialDiagram compact m={m} r={r} id={category} />
                <p>{spaceSentence(r)}</p>
              </>
            ) : (
              <p>
                Enter equipment and room measurements to calculate this layout.
              </p>
            )}
            {o.recommendation && <p>{o.recommendation}</p>}
            {o.benefits.length + o.tradeoffs.length + o.measure.length > 0 && (
              <details>
                <summary>Further considerations</summary>
                <Lines
                  title="Considerations"
                  items={[...o.benefits, ...o.tradeoffs, ...o.measure]}
                />
              </details>
            )}
          </article>
        );
      })}
    </div>
  );
}
