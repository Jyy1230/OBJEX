"use client";
import { usePathname } from "next/navigation";
import { planningFacts } from "../spatial/planning-facts";
import { FactCards } from "./fact-cards";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AIPanel, Privacy, AIState, Lines } from "./shared";
import { useAI, useAIState } from "./use-ai";
import { publicPlan, stable } from "./contracts";
import type { Plan, SpatialMeasurements } from "../spatial/types";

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
  const facts = planningFacts(plan, { id, m, comparisonIds });
  const pathname = usePathname();
  return (
    <AIPanel title="AI Planning Insights">
      <p className="text-small text-muted">
        Optional explanations of your current inputs. The measurement engine
        below remains the source of truth.
      </p>
      <details className="planning-facts-disclosure">
        <summary className="min-h-11 cursor-pointer text-small font-semibold">
          Calculated planning facts
        </summary>
        <FactCards facts={facts} />
      </details>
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
        Get AI insights
      </Button>
      {onApply && (
        <Button
          className="secondary"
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
      {advice.error && (
        <section
          className="safety-note !block space-y-2"
          aria-label="Manual planning fallback"
        >
          <h3 className="font-semibold">
            Manual planning fallback · Not AI-generated
          </h3>
          <p className="text-small">
            Use the calculated results and review your measurements. Recheck any
            shortfall, confirm the actual transport configuration with your
            supplier, and review your preparation checklist. No AI suggestion
            was applied.
          </p>
        </section>
      )}
      {!current && (advice.data || layout.data) && (
        <p className="safety-note">
          Inputs changed. Previous AI suggestions are outdated; request again if
          needed.
        </p>
      )}
      {current && advice.data && (
        <div className="space-y-3">
          {advice.data.headline && (
            <h3 className="font-semibold">{advice.data.headline}</h3>
          )}
          <Lines title="Findings" items={advice.data.findings.slice(0, 2)} />
          <Lines title="Next steps" items={advice.data.nextSteps.slice(0, 2)} />
          {(advice.data.findings.length > 2 ||
            advice.data.nextSteps.length > 2) && (
            <details>
              <summary className="min-h-11 cursor-pointer text-small font-semibold">
                More insights
              </summary>
              <Lines
                title="Further findings"
                items={advice.data.findings.slice(2)}
              />
              <Lines
                title="Further steps"
                items={advice.data.nextSteps.slice(2)}
              />
            </details>
          )}
          <details>
            <summary className="min-h-11 cursor-pointer text-small font-semibold">
              More to verify
            </summary>
            <Lines title="Information to verify" items={advice.data.verify} />
          </details>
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
            doorway={facts.entries[0]?.doorway}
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
        ]
          .filter(([path]) => path !== pathname)
          .map(([path, label]) => (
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
            doorway={facts.entries[0]?.doorway}
            category={resolveEquipment(plan, id)?.category ?? id}
            onApply={onApply}
          />
          <Lines title="Limitations" items={layout.data.limitations} />
        </>
      )}
    </AIPanel>
  );
}
