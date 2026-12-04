import Link from "next/link";
import { Ruler, DoorOpen, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { PlanningFacts } from "../spatial/planning-facts";
/** Only application calculations and recorded states, never model-generated prose. */
export function FactCards({
  facts,
  showIssues = true,
}: {
  facts: PlanningFacts;
  showIssues?: boolean;
}) {
  return (
    <section className="space-y-3" aria-label="Current saved planning facts">
      <p className="text-caption text-accent">
        Calculated and recorded facts · Not AI-generated
      </p>
      {facts.entries.map((e) => (
        <article key={e.id} className="fact-strip">
          <h3 className="font-semibold">{e.name}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-2 text-small font-semibold">
                <Ruler size={18} aria-hidden />
                Footprint:{" "}
                {e.space
                  ? e.space.footprintFits
                    ? "Fits"
                    : "Does not fit"
                  : "Measurements needed"}
              </p>
              {e.space && (
                <dl className="fact-metrics">
                  <div>
                    <dt>Required</dt>
                    <dd>
                      {e.space.requiredWidth} × {e.space.requiredDepth} cm
                    </dd>
                  </div>
                  <div>
                    <dt>Selected allowances</dt>
                    <dd>
                      {e.space.allowancesRequested
                        ? e.space.allowancesReviewed
                          ? e.space.allowanceFits
                            ? "Fit"
                            : "Do not fit"
                          : "Review required"
                        : "Not requested"}
                    </dd>
                  </div>
                  <div>
                    <dt>Unused total width / depth</dt>
                    <dd>
                      {e.space.unusedWidth} / {e.space.unusedDepth} cm
                    </dd>
                  </div>
                </dl>
              )}
            </div>
            <div>
              <p className="flex items-center gap-2 text-small font-semibold">
                <DoorOpen size={18} aria-hidden />
                Doorway: {e.doorway.state}
              </p>
              <dl className="fact-metrics">
                <div>
                  <dt>Transport configuration</dt>
                  <dd>
                    {e.doorway.configuration ?? "Not recorded"}
                    {e.doorway.configuration &&
                      ` · ${e.fields.transportConfiguration.state}`}
                  </dd>
                </div>
                {e.doorway.remaining !== null && (
                  <div>
                    <dt>
                      {e.doorway.remaining < 0
                        ? "Width shortfall"
                        : "Remaining total width"}
                    </dt>
                    <dd>{Math.abs(e.doorway.remaining)} cm</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </article>
      ))}
      {showIssues && facts.issues.length > 0 && (
        <div className="space-y-2">
          <h3 className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={18} aria-hidden />
            Attention required
          </h3>
          {facts.issues.map((i) => (
            <p className="text-small" key={i.id}>
              {i.text}{" "}
              <Link
                className="inline-flex min-h-11 items-center text-accent underline"
                href={i.action.href}
              >
                {i.action.label}
              </Link>
            </p>
          ))}
        </div>
      )}
      <details className="text-small">
        <summary className="min-h-11 cursor-pointer font-semibold">
          Recorded fields and missing information
        </summary>
        {facts.entries.map((e) => (
          <div key={e.id} className="my-3">
            <h4 className="font-semibold">{e.name}</h4>
            <dl className="mt-2 space-y-2">
              {Object.entries(e.fields).map(([k, f]) => (
                <div
                  className="flex flex-wrap justify-between gap-2 border-b border-border py-1"
                  key={k}
                >
                  <dt>{f.label}</dt>
                  <dd>
                    {f.value !== undefined ? `${f.value} · ` : ""}
                    {f.state.replaceAll("-", " ")}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        {!facts.missing.length && (
          <p className="flex gap-2">
            <CheckCircle2 size={18} aria-hidden />
            No required recorded fields are missing or awaiting confirmation.
          </p>
        )}
      </details>
    </section>
  );
}
