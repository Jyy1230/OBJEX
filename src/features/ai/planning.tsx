"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AIPanel, Privacy, AIState, Lines } from "./shared";
import { useAI, useAIState } from "./use-ai";
import { publicPlan, stable } from "./contracts";
import type { Plan, SpatialMeasurements } from "../spatial/types";
import { safePlanning, checkDoorway, compareSpatial } from "../spatial/engine";
import { resolveEquipment } from "../spatial/store";
import { OrientationCards } from "./orientation-cards";
import { manualOrientations } from "./orientation-options";
import Link from "next/link";
import { contextPath } from "../planning/assets";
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
        className="safety-note !block space-y-1 text-small"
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
      <p className="text-caption text-muted">
        {!consent
          ? "Consent is required for AI requests. Manual comparison below needs no AI consent."
          : advice.busy || layout.busy
            ? "A request is processing; duplicate submissions are disabled."
            : "Explain summarises the current calculated result. Layout alternatives compare supported orientations."}
      </p>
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
      {onApply && (
        <details className="mt-4" open={Boolean(layout.error)}>
          <summary className="min-h-11 cursor-pointer text-small font-semibold">
            Manual orientation comparison — calculated, not AI
          </summary>
          <OrientationCards
            manual
            options={manualOrientations}
            m={m ?? plan.measurements[id] ?? {}}
            category={resolveEquipment(plan, id)?.category ?? id}
            onApply={onApply}
          />
        </details>
      )}
      <nav
        aria-label="Planning next actions"
        className="flex flex-wrap gap-3 text-small text-accent"
      >
        {[
          ["/space-fit", "Review measurements / orientation"],
          ["/doorway", "Check doorway"],
          ["/compare", "Compare equipment"],
          ["/my-plan", "Open My Plan"],
        ].map(([path, label]) => (
          <Link
            className="inline-flex min-h-11 items-center"
            href={contextPath(path, id)}
            key={path}
          >
            {label}
          </Link>
        ))}
      </nav>
      {current && layout.data && (
        <>
          <OrientationCards
            options={layout.data.options}
            m={m ?? plan.measurements[id] ?? {}}
            category={resolveEquipment(plan, id)?.category ?? id}
            onApply={onApply}
          />
          <Lines title="Limitations" items={layout.data.limitations} />
        </>
      )}
    </AIPanel>
  );
}
