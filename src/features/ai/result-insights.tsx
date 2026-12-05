"use client";
import Link from "next/link";
import { useState } from "react";
import { Sparkles, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Plan, SpatialMeasurements } from "../spatial/types";
import type { assessPlanning } from "../spatial/engine";
import { Privacy } from "./shared";
import { useAI, useAIState } from "./use-ai";
import { publicPlan, stable } from "./contracts";
import { equipmentReportPlan } from "../spatial/report-scope";
import { confirmedObservations } from "./local";
import { spaceSentence } from "../spatial/footprint";
import { SpatialDiagram } from "../spatial/diagrams";
import { useSessionState } from "../spatial/active-session";
type Result = ReturnType<typeof assessPlanning>;
export function ResultInsights({
  plan,
  id,
  m,
  result,
  onPreview,
  onEdit,
}: {
  plan: Plan;
  id: string;
  m: SpatialMeasurements;
  result: Result | null;
  onPreview: (o: "original" | "rotated") => void;
  onEdit: () => void;
}) {
  const advice = useAI("spatial-advice", id),
    layout = useAI("recommend-layout", id),
    local = useAIState();
  const [consent, setConsent] = useSessionState(
      `result-insights:${id}:consent`,
      false,
    ),
    [generatedFor, setGeneratedFor] = useSessionState(
      `result-insights:${id}:source`,
      "",
    ),
    [showPositions, setShowPositions] = useState(false);
  const scoped = equipmentReportPlan(
    {
      ...plan,
      selected: [id],
      measurements: { ...plan.measurements, [id]: m },
    },
    id,
  )!;
  const measurements = { ...m, previewOrientation: result?.orientation };
  const payload = {
    equipmentId: id,
    plan: publicPlan(scoped, [id]),
    measurements,
    observations: confirmedObservations(scoped, local.state),
  };
  const signature = stable(payload),
    current = generatedFor === signature;
  const data = current ? advice.data : null,
    positions = current ? layout.data : null;
  const alternate = result
    ? result.orientation === "original"
      ? result.rotated
      : result.original
    : null;
  return (
    <details
      className="result-insights ai-panel"
      aria-label="AI result explanation"
    >
      <summary>
        <Sparkles size={20} aria-hidden />
        <span>
          {!result
            ? "Complete your measurements"
            : result.footprintFits
              ? "Understand your result"
              : "Why does it not fit?"}
        </span>
        <ChevronDown size={18} aria-hidden className="ai-chevron" />
      </summary>
      {!result ? (
        <div className="result-insights-content">
          <p>Enter equipment and room dimensions, then check the result.</p>
          <button className="secondary" onClick={onEdit}>
            Enter measurements
          </button>
        </div>
      ) : (
        <div className="result-insights-content">
          <p>
            {result.footprintFits
              ? "Get a simple explanation of your available space."
              : "Let AI explain the result and suggest what you can do next."}
          </p>
          <Privacy concise checked={consent} onChange={setConsent} />
          <Button
            disabled={!consent || advice.busy || layout.busy}
            onClick={() => {
              setGeneratedFor(signature);
              layout.clear();
              void advice.run(payload);
            }}
          >
            {advice.busy ? "Explaining…" : "Explain my result"}
          </Button>
          {advice.error && (
            <p role="alert">
              {advice.error} Your calculated result is still available.
            </p>
          )}
          {data && (
            <div className="simple-ai-answer">
              <section>
                <h3>
                  {result.footprintFits
                    ? "Your available space"
                    : "Why it doesn’t fit"}
                </h3>
                <p>{spaceSentence(result)}</p>
                {data.findings[0] && <p>{data.findings[0]}</p>}
              </section>
              <section>
                <h3>What you can do</h3>
                <ul>
                  {data.nextSteps.slice(0, 3).map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h3>Next step</h3>
                {!result.footprintFits && alternate?.footprintFits ? (
                  <button
                    className="secondary"
                    onClick={() => onPreview(alternate.orientation)}
                  >
                    View alternative position
                  </button>
                ) : !result.footprintFits ? (
                  <Link
                    className="secondary"
                    href={`/compare?equipment=${encodeURIComponent(id)}`}
                  >
                    Compare other equipment
                  </Link>
                ) : (
                  <button className="secondary" onClick={onEdit}>
                    Edit measurements
                  </button>
                )}
              </section>
            </div>
          )}
          <Button
            variant="secondary"
            onClick={() => setShowPositions(!showPositions)}
          >
            {showPositions ? "Hide positions" : "Explore positions"}
          </Button>
          {showPositions && (
            <section className="inline-position-options">
              <h3>Alternative positions</h3>
              <div className="grid gap-4">
                {[result.original, result.rotated].map((option) => (
                  <article key={option.orientation}>
                    <h4>
                      {option.orientation === "original"
                        ? "Original position"
                        : "Sideways position"}{" "}
                      · {option.footprintFits ? "Fits" : "Does not fit"}
                    </h4>
                    <SpatialDiagram
                      compact
                      m={m}
                      r={{ ...result, ...option }}
                      id={id}
                    />
                    <p>{spaceSentence({ ...result, ...option })}</p>
                    <button
                      className="secondary"
                      onClick={() => onPreview(option.orientation)}
                    >
                      Preview this position
                    </button>
                  </article>
                ))}
              </div>
              <Button
                variant="secondary"
                disabled={!consent || advice.busy || layout.busy}
                onClick={() => {
                  setGeneratedFor(signature);
                  advice.clear();
                  void layout.run(payload);
                }}
              >
                Ask AI about positions
              </Button>
              {layout.busy && <p role="status">Reviewing positions…</p>}
              {layout.error && (
                <p role="alert">
                  {layout.error} Both calculated positions remain available.
                </p>
              )}
              {positions && (
                <ul>
                  {positions.options.map((option, i) => (
                    <li key={i}>{option.recommendation}</li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {!current && (advice.data || layout.data) && (
            <p role="status">
              The preview changed. Request a new explanation if needed.
            </p>
          )}
        </div>
      )}
    </details>
  );
}
