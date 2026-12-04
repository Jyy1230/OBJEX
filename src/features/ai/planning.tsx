"use client";
import { MeasurementBars } from "../spatial/planning-visuals";
import { spacePath, type PlanningView } from "../spatial/workflow";
import { safePlanning } from "../spatial/engine";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Sparkles, ArrowRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { planningFacts } from "../spatial/planning-facts";
import { FactCards } from "./fact-cards";
import { useSessionState } from "../spatial/active-session";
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
  guided = false,
  screen = "summary",
  onView,
  onEdit,
}: {
  guided?: boolean;
  screen?: PlanningView;
  onView?: (v: PlanningView) => void;
  onEdit?: () => void;
  plan: Plan;
  id: string;
  m?: SpatialMeasurements;
  comparisonIds?: string[];
  onApply?: (orientation: "original" | "rotated") => void;
}) {
  const advice = useAI("spatial-advice", id),
    layout = useAI("recommend-layout", id);
  const local = useAIState();
  const [consent, setConsent] = useSessionState(
      `planning:${id}` + ":consent",
      false,
    ),
    [source, setSource] = useSessionState(`planning:${id}` + ":source", "");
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
  if (guided) {
    const measurements = m ?? plan.measurements[id] ?? {},
      entry = facts.entries[0];
    const original = safePlanning({ ...measurements, orientation: "original" }),
      rotated = safePlanning({ ...measurements, orientation: "rotated" });
    const readyComparisons =
      original && rotated && (!original.advanced || original.reviewed);
    const neither =
      readyComparisons &&
      [original, rotated].every(
        (r) => !r.footprintFits || (r.advanced && r.allowanceFits !== true),
      );
    const explain = () => {
      setSource(signature);
      void advice.run(input);
      onView?.("insights");
    };
    const layouts = () => {
      setSource(signature);
      onView?.("layouts");
      if (consent) void layout.run(input);
    };
    if (screen === "result") return null;
    if (screen === "layouts")
      return (
        <section className="guided-layouts" aria-label="Compare layouts">
          <p className="workflow-description">
            Compare the same equipment and selected allowances in each supported
            orientation.
          </p>
          <p className="room-criteria">
            Room {measurements.roomWidth ?? "—"} ×{" "}
            {measurements.roomDepth ?? "—"} cm
          </p>
          {layout.busy && (
            <p role="status" className="ai-loading">
              Preparing layout suggestions…
            </p>
          )}
          {layout.error && (
            <p role="alert" className="safety-note">
              {layout.error} Manual calculations remain available.
            </p>
          )}
          <p className="text-caption text-accent">
            {current && layout.data
              ? "AI-assisted commentary · Calculated geometry"
              : "Manual orientation comparison — calculated, not AI"}
          </p>
          <OrientationCards
            manual={!(current && layout.data)}
            options={
              current && layout.data ? layout.data.options : manualOrientations
            }
            m={measurements}
            category={resolveEquipment(plan, id)?.category ?? id}
            doorway={entry?.doorway}
            onApply={onApply}
          />
          {neither && (
            <p className="safety-note">
              Neither orientation fits your selected space criteria and
              allowances.
            </p>
          )}
          {!readyComparisons && (
            <p className="safety-note">
              Confirm all measurements and review selected allowances before
              comparing fit.
            </p>
          )}
          {current && layout.data && (
            <Lines title="Limitations" items={layout.data.limitations} />
          )}
          {!layout.data && (
            <details className="workflow-details">
              <summary>Optional AI layout commentary</summary>
              <Privacy concise checked={consent} onChange={setConsent} />
              <Button
                type="button"
                disabled={!consent || layout.busy || advice.busy}
                onClick={layouts}
              >
                Suggest layout alternatives
              </Button>
            </details>
          )}
          <Button type="button" className="workflow-primary" onClick={onEdit}>
            Edit measurements
          </Button>
          <button
            type="button"
            className="secondary w-full"
            onClick={() => onView?.("summary")}
          >
            Back to results
          </button>
        </section>
      );
    return (
      <section className="guided-planning-ai" aria-label="AI planning insights">
        {screen === "summary" && (
          <>
            <h2 className="text-h2 font-semibold">AI planning insights</h2>
            <p className="mt-2 text-small">
              Get an explanation and explore layout alternatives.
            </p>
          </>
        )}
        {screen === "insights" && (
          <>
            <p className="ai-review-label">
              <Sparkles size={17} aria-hidden />
              AI-assisted · Review required
            </p>
            {advice.busy && (
              <div role="status" className="ai-skeleton">
                <span />
                <span />
                <p>Reviewing your planning results…</p>
              </div>
            )}
            {current && advice.data && (
              <>
                {advice.data.headline && (
                  <h2 className="ai-key-insight">{advice.data.headline}</h2>
                )}
                {entry?.space && (
                  <div className="calculated-comparison">
                    <p className="text-caption text-muted">
                      Calculated width comparison · Not an AI measurement
                    </p>
                    <MeasurementBars
                      available={entry.space.roomWidth!}
                      required={entry.space.requiredWidth}
                    />
                  </div>
                )}
                <div className="ai-action-suggestions">
                  {advice.data.nextSteps.slice(0, 3).map((text, i) => (
                    <div key={text}>
                      <span>{i + 1}</span>
                      <p>{text}</p>
                    </div>
                  ))}
                </div>
                <div className="ai-context-actions">
                  {entry?.space?.allowancesRequested && (
                    <Link
                      className="summary-action-link"
                      href={spacePath(id, "access")}
                    >
                      <EquipmentThumbnail id={id} className="h-16 w-16" />
                      <span>Review access space</span>
                      <ArrowRight size={18} aria-hidden />
                    </Link>
                  )}
                  {entry?.doorway.state !== "Not applicable by user" && (
                    <Link
                      href={contextPath("/doorway", id)}
                      className="summary-action-link"
                    >
                      <span className="context-door-icon">↔</span>
                      <span>Check doorway</span>
                      <ArrowRight size={18} aria-hidden />
                    </Link>
                  )}
                </div>
                <details className="workflow-details">
                  <summary>More AI considerations</summary>
                  <Lines title="Findings" items={advice.data.findings} />
                  <Lines
                    title="Further steps"
                    items={advice.data.nextSteps.slice(3)}
                  />
                  <Lines
                    title="Information to verify"
                    items={advice.data.verify}
                  />
                </details>
              </>
            )}
            {!current && (advice.data || layout.data) && (
              <p className="safety-note">
                Inputs changed. Previous AI suggestions are outdated.
              </p>
            )}
            {advice.error && (
              <div role="alert" className="safety-note">
                <h2 className="font-semibold">
                  Manual planning fallback · Not AI-generated
                </h2>
                <p>{advice.error}</p>
                <p>
                  Use the calculated facts and continue with manual orientation
                  comparison.
                </p>
              </div>
            )}
          </>
        )}
        {!(screen === "insights" && current && advice.data) && (
          <div className="ai-consent-section">
            <Privacy concise checked={consent} onChange={setConsent} />
            <Button
              type="button"
              className="workflow-primary"
              disabled={!consent || advice.busy || layout.busy}
              onClick={explain}
            >
              Explain results
            </Button>
          </div>
        )}
        {screen === "insights" && !advice.busy && (
          <Button type="button" className="workflow-primary" onClick={layouts}>
            Explore layout alternatives
          </Button>
        )}
        {screen === "insights" && (
          <details className="workflow-details">
            <summary>Calculated facts & sources</summary>
            <FactCards facts={facts} />
          </details>
        )}
        {screen === "summary" ? (
          <Link
            href={contextPath("/my-plan", id)}
            className="text-action justify-center w-full"
          >
            Continue without AI
          </Link>
        ) : (
          <button
            type="button"
            className="text-action justify-center w-full"
            onClick={() => onView?.("summary")}
          >
            Back to results
          </button>
        )}
        <p className="text-caption text-muted">
          Planning support, not a clinical or safety assessment. Calculations
          remain authoritative.
        </p>
      </section>
    );
  }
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
