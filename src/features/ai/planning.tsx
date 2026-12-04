"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AIPanel, Privacy, AIState, Lines } from "./shared";
import { useAI, useAIState } from "./use-ai";
import { publicPlan, stable } from "./contracts";
import type { Plan, SpatialMeasurements } from "../spatial/types";
import { safePlanning, checkDoorway, compareSpatial } from "../spatial/engine";
import { resolveEquipment } from "../spatial/store";
import { SpatialDiagram } from "../spatial/diagrams";
export function PlanningAI({
  plan,
  id,
  m,
  comparisonIds,
  onApply,
}: {
  plan: Plan;
  id: string;
  m?: SpatialMeasurements;
  comparisonIds?: string[];
  onApply?: (orientation: "original" | "rotated") => void;
}) {
  const advice = useAI("spatial-advice"),
    layout = useAI("recommend-layout");
  const local = useAIState();
  const [consent, setConsent] = useState(false),
    [preview, setPreview] = useState<"original" | "rotated">("original"),
    [source, setSource] = useState("");
  const observations = local.state.observations[id]?.items ?? [];
  const signature = stable({
    plan: publicPlan(plan, comparisonIds ?? [id]),
    id,
    m,
    comparisonIds,
    observations,
  });
  const current = source === signature;
  const input = {
    plan: publicPlan(plan, comparisonIds ?? [id]),
    equipmentId: id,
    measurements: m,
    comparisonIds,
    observations,
  };
  const result = safePlanning(m ?? plan.measurements[id]),
    door = checkDoorway(plan.doorways[id]);
  const shared = comparisonIds?.map((id) => ({
    id,
    category: resolveEquipment(plan, id)?.category ?? "Other",
    measurements: plan.measurements[id] ?? {},
    doorway:
      plan.optional[id]?.doorway === "na" ? undefined : plan.doorways[id],
  }));
  const comparison = shared
    ? compareSpatial(shared, m ?? plan.scenario ?? {})
    : null;
  return (
    <AIPanel title="AI Planning Insights">
      <p className="text-small text-muted">
        Optional explanations of your current inputs. The measurement engine
        below remains the source of truth.
      </p>
      <div
        className="safety-note space-y-1 text-small"
        aria-label="Calculated facts"
      >
        {comparison ? (
          <p>{comparison.explanation}</p>
        ) : (
          <>
            <p>
              Footprint:{" "}
              {result
                ? result.footprintFits
                  ? "Fits"
                  : "Does not fit"
                : "Measurements needed"}
            </p>
            <p>
              Selected allowances:{" "}
              {result
                ? result.advanced
                  ? result.reviewed
                    ? result.allowanceFits
                      ? "Fit"
                      : "Do not fit"
                    : "Review required"
                  : "Not requested"
                : "Unknown"}
            </p>
            {result && (
              <>
                <p>
                  Required: {result.requiredWidth} × {result.requiredDepth} cm
                </p>
                <p>
                  Width shortfall: {Math.max(0, -result.unusedWidth)} cm · Depth
                  shortfall: {Math.max(0, -result.unusedDepth)} cm
                </p>
              </>
            )}
            <p>
              Doorway: {door.state}
              {door.remaining !== null
                ? ` · shortfall ${Math.max(0, -door.remaining)} cm`
                : ""}
            </p>
          </>
        )}
      </div>
      <Privacy checked={consent} onChange={setConsent} />
      <Button
        type="button"
        disabled={!consent || advice.busy || layout.busy}
        onClick={() => {
          layout.clear();
          setSource(signature);
          void advice.run(input);
        }}
      >
        Explain planning results
      </Button>
      {onApply && (
        <Button
          type="button"
          disabled={!consent || advice.busy || layout.busy}
          onClick={() => {
            advice.clear();
            setSource(signature);
            void layout.run(input);
          }}
        >
          Suggest layout alternatives
        </Button>
      )}
      <AIState
        busy={advice.busy || layout.busy}
        error={advice.error || layout.error}
        available={current && !!(advice.data || layout.data)}
      />
      {!current && (advice.data || layout.data) && (
        <p className="safety-note">
          Inputs changed. Previous AI suggestions are outdated; request again if
          needed.
        </p>
      )}
      {current && advice.data && (
        <div className="space-y-3">
          <h3 className="font-semibold">{advice.data.headline}</h3>
          <Lines title="Findings" items={advice.data.findings} />
          <Lines title="Next steps" items={advice.data.nextSteps} />
          <Lines title="Information to verify" items={advice.data.verify} />
        </div>
      )}
      {current && layout.data && (
        <>
          <div className="grid gap-3">
            {layout.data.options.map((o, i) => {
              const measurement = {
                ...(m ?? plan.measurements[id]),
                orientation:
                  o.orientation === "qualitative"
                    ? ("original" as const)
                    : o.orientation,
              };
              const calculated =
                o.orientation === "qualitative"
                  ? null
                  : safePlanning(measurement);
              return (
                <article
                  className="rounded-control border border-border p-3"
                  key={i}
                >
                  <p className="text-caption text-accent">
                    {calculated
                      ? "Calculated orientation + AI commentary"
                      : "Qualitative suggestion · Unverified assumptions"}
                  </p>
                  <h3 className="font-semibold">{o.title}</h3>
                  <p className="mt-2 text-small">{o.recommendation}</p>
                  <Lines title="Benefits" items={o.benefits} />
                  <Lines title="Trade-offs" items={o.tradeoffs} />
                  <Lines title="Measurements to review" items={o.measure} />
                  {calculated && (
                    <>
                      <p className="my-2 text-small">
                        Engine result: {calculated.status} ·{" "}
                        {calculated.requiredWidth} × {calculated.requiredDepth}{" "}
                        cm
                      </p>
                      <button
                        className="secondary"
                        type="button"
                        onClick={() =>
                          setPreview(o.orientation as "original" | "rotated")
                        }
                      >
                        Preview this orientation
                      </button>
                      {preview === o.orientation && (
                        <SpatialDiagram
                          m={measurement}
                          r={calculated}
                          id={resolveEquipment(plan, id)?.category ?? id}
                        />
                      )}
                      <button
                        className="secondary mt-3"
                        type="button"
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
                  {!calculated && (
                    <p className="text-small text-muted">
                      Review required measurements in the manual form. No
                      detailed floor plan or altered allowances are inferred.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
          <Lines title="Limitations" items={layout.data.limitations} />
        </>
      )}
    </AIPanel>
  );
}
