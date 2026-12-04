"use client";
import {
  ClipboardList,
  ListChecks,
  MessagesSquare,
  CircleHelp,
  Lightbulb,
} from "lucide-react";
import Link from "next/link";
import { Disclosure } from "../planning/visual-ui";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { resolveEquipment } from "../spatial/store";
import {
  PreparationIllustration,
  PreparationIssueRow,
} from "../spatial/preparation-ui";
import { planningFacts, missingInformation } from "../spatial/planning-facts";
import { FactCards } from "./fact-cards";
import { validateAIOutput } from "./validation";
import { useSessionState } from "../spatial/active-session";
import { Button } from "@/components/ui/button";
import { useAI, useAIState } from "./use-ai";
import { Privacy, AIState, Lines } from "./shared";
import { publicPlan, stable, type AIResults } from "./contracts";
import { confirmedObservations, reportFingerprint } from "./local";
import type { Plan } from "../spatial/types";
export function AISummary({
  plan,
  compact = false,
  journey = false,
}: {
  plan: Plan;
  compact?: boolean;
  journey?: boolean;
}) {
  const ai = useAI("summarise-report"),
    local = useAIState();
  const [consent, setConsent] = useSessionState("summary" + ":consent", false),
    [source, setSource] = useSessionState("summary" + ":source", "");
  const fingerprint = reportFingerprint(plan, local.state);
  const facts = planningFacts(plan);
  const stale =
    !!local.state.summary && local.state.summary.fingerprint !== fingerprint;
  const raw =
    ai.data && source === fingerprint ? ai.data : local.state.summary?.data;
  let data: AIResults["summarise-report"] | undefined;
  try {
    data = raw ? validateAIOutput("summarise-report", raw) : undefined;
  } catch {
    /* Preserve stored legacy data without displaying unvalidated guidance. */
  }
  const outdated = ai.data ? source !== fingerprint : stale;
  const summarySaved = Boolean(
    data &&
    local.state.summary?.fingerprint === fingerprint &&
    stable(local.state.summary.data) === stable(raw),
  );
  if (journey) {
    const controls = (
      <div className="summary-consent">
        <h3>Using your saved plan</h3>
        <div className="summary-equipment-preview">
          {plan.selected.map((id) => {
            const item = resolveEquipment(plan, id);
            return item ? (
              <div key={id}>
                <EquipmentThumbnail
                  id={id}
                  image={item.referenceImage}
                  name={item.name}
                  className="h-24 w-full"
                />
                <strong>{item.name}</strong>
              </div>
            ) : null;
          })}
        </div>
        <Privacy checked={consent} onChange={setConsent} />
        <Disclosure title="How your data is used">
          <p>
            Only your current saved equipment plan and user-confirmed
            observations are sent to external AI via Vercel AI Gateway. Photos
            are not saved or included here. Avoid personal details and medical
            records. No inputs are sent until you choose Generate AI Summary.
          </p>
          <p>
            AI suggestions do not replace confirmed measurements, your supplier
            or care team. The standard report remains available without consent.
          </p>
        </Disclosure>
        {!plan.selected.length && <p>Save equipment to My Plan first.</p>}
        {!!plan.selected.length && !publicPlan(plan, plan.selected) && (
          <p role="status">
            This plan exceeds AI input limits or contains unsupported inputs.
            Use the standard report.
          </p>
        )}
        <Button
          className="w-full"
          disabled={
            !consent ||
            ai.busy ||
            !plan.selected.length ||
            !publicPlan(plan, plan.selected)
          }
          onClick={() => {
            setSource(fingerprint);
            void ai.run({
              plan: publicPlan(plan, plan.selected),
              observations: confirmedObservations(plan, local.state),
            });
          }}
        >
          Generate AI Summary
        </Button>
        <AIState busy={ai.busy} error={ai.error} />
        <Link className="secondary w-full" href="/report">
          View standard report
        </Link>
      </div>
    );
    return (
      <section
        className="preparation-ai-summary"
        aria-label="AI preparation summary"
        data-has-summary={!!data}
      >
        {!data ? (
          <>
            <header className="preparation-hero">
              <PreparationIllustration />
              <h2>Get a clearer next-step plan.</h2>
              <p>Optional planning support using your saved plan.</p>
            </header>
            {controls}
          </>
        ) : (
          <>
            <p className="preparation-badge badge-checked">
              AI-assisted · Review required
            </p>
            <h2 className="preparation-ai-title">Your AI summary</h2>
            {outdated ? (
              <>
                <p className="safety-note" role="status">
                  OUTDATED — underlying plan changed; review or generate again.
                </p>
                <details className="disclosure">
                  <summary>View previous AI summary — outdated</summary>
                  <p>
                    Historical suggestions only. Current facts remain
                    authoritative.
                  </p>
                  <SummarySections data={{ ...data, missing: [] }} />
                </details>
                {controls}
              </>
            ) : (
              <>
                <div className="preparation-summary-hero">
                  <PreparationIllustration />
                  <p>{data.overview}</p>
                </div>
                {data.steps.length > 0 && (
                  <section className="preparation-section">
                    <h3>AI suggested next steps</h3>
                    <ol className="preparation-ai-steps">
                      {data.steps.slice(0, 3).map((text, i) => (
                        <li key={i}>
                          <span>{i + 1}</span>
                          <p>{text}</p>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
                <section className="preparation-section">
                  <h3>Resolve recorded planning issues</h3>
                  <p className="text-caption text-muted">
                    Calculated from saved inputs, separate from AI
                    recommendations.
                  </p>
                  {facts.issues.slice(0, 3).map((issue) => (
                    <PreparationIssueRow
                      key={issue.id}
                      plan={plan}
                      issue={issue}
                      thumbnail
                    />
                  ))}
                  {!facts.issues.length && (
                    <p>
                      No unresolved items under your saved criteria. This is not
                      safety clearance.
                    </p>
                  )}
                </section>
                <Disclosure title="Full AI summary & questions">
                  <SummarySections
                    data={{ ...data, missing: missingInformation(facts) }}
                  />
                </Disclosure>
                <Disclosure title="Generate again">{controls}</Disclosure>
              </>
            )}
            {summarySaved && (
              <p className="preferred-confirmation" role="status">
                AI summary saved on this device
              </p>
            )}
            {ai.data && source === fingerprint && !summarySaved && (
              <div className="preparation-summary-save">
                <p>
                  New result is not saved until you choose Save AI summary
                  locally.
                </p>
                <Button
                  className="secondary w-full"
                  onClick={() =>
                    local.save({
                      ...local.state,
                      summary: {
                        data: ai.data!,
                        model: ai.model,
                        createdAt: new Date().toISOString(),
                        fingerprint,
                      },
                    })
                  }
                >
                  Save AI summary locally
                </Button>
              </div>
            )}
            {local.state.summary && (
              <button
                className="text-action"
                onClick={() => {
                  const next = { ...local.state };
                  delete next.summary;
                  local.save(next);
                  ai.clear();
                }}
              >
                Remove saved AI summary
              </button>
            )}
            {ai.error && (
              <AIState busy={ai.busy} error={ai.error} available={!!data} />
            )}
          </>
        )}
        <Disclosure title="Calculated facts & sources">
          <FactCards facts={facts} showIssues={false} />
        </Disclosure>
        {local.warning && <p role="alert">{local.warning}</p>}
        <p className="text-caption text-muted">
          AI suggestions require review and do not replace confirmed
          measurements.
        </p>
        {data && (
          <Link className="primary-summary-link" href="/report">
            View preparation report
          </Link>
        )}
        <Link className="secondary w-full" href="/my-plan">
          Back to My Plan
        </Link>
      </section>
    );
  }
  return (
    <section
      data-has-summary={!!data}
      className="panel ai-panel my-5"
      aria-label="AI preparation summary"
    >
      <div className="print-hidden space-y-4">
        <h2 className="text-h3 font-semibold">AI preparation summary</h2>
        <p className="text-small text-muted">
          Optional. Only the current saved plan and user-confirmed observations
          are sent. Your normal report stays available.
        </p>
        {!publicPlan(plan, plan.selected) && (
          <p className="safety-note">
            This plan exceeds the current AI input limits or contains
            unsupported saved inputs. The normal report remains available.
          </p>
        )}
        <p className="text-caption text-muted">
          {!plan.selected.length
            ? "Save equipment to My Plan first."
            : !consent
              ? "Consent is required to generate an AI summary. Your normal report remains available."
              : ai.busy
                ? "Summary request is processing; duplicate submissions are disabled."
                : "Generate only when you want a new summary; saved results do not regenerate automatically."}
        </p>
        <Privacy checked={consent} onChange={setConsent} />
        <Button
          type="button"
          disabled={
            !consent ||
            ai.busy ||
            !plan.selected.length ||
            !publicPlan(plan, plan.selected)
          }
          onClick={() => {
            setSource(fingerprint);
            void ai.run({
              plan: publicPlan(plan, plan.selected),
              observations: confirmedObservations(plan, local.state),
            });
          }}
        >
          Generate AI Summary
        </Button>
        <AIState busy={ai.busy} error={ai.error} available={!!data} />
        {ai.data && source === fingerprint && (
          <Button
            type="button"
            onClick={() =>
              local.save({
                ...local.state,
                summary: {
                  data: ai.data!,
                  model: ai.model,
                  createdAt: new Date().toISOString(),
                  fingerprint,
                },
              })
            }
          >
            Save AI summary locally
          </Button>
        )}
        {local.state.summary && (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              const next = { ...local.state };
              delete next.summary;
              local.save(next);
              ai.clear();
            }}
          >
            Remove saved AI summary
          </button>
        )}
        {local.warning && <p role="alert">{local.warning}</p>}
      </div>
      <div className="mt-5">
        {compact ? (
          <details>
            <summary className="min-h-11 cursor-pointer text-small font-semibold">
              Saved facts & missing information
            </summary>
            <FactCards facts={facts} showIssues={false} />
          </details>
        ) : (
          <FactCards facts={facts} showIssues={false} />
        )}
      </div>
      {data && (
        <div className="space-y-3 break-words">
          <p className="mt-4 text-caption text-accent">
            AI-assisted ·{" "}
            {outdated
              ? "OUTDATED — underlying plan changed; review or generate again"
              : "Review required — not a safety or readiness certification"}
          </p>
          {ai.data && (
            <p className="print-hidden text-caption text-muted">
              New result is not saved until you choose Save AI summary locally.
            </p>
          )}
          {outdated ? (
            <details>
              <summary className="min-h-11 cursor-pointer text-small font-semibold">
                View previous AI summary — outdated
              </summary>
              <p className="text-small">
                Historical suggestions only. Current recorded facts are shown
                above.
              </p>
              <SummarySections data={{ ...data, missing: [] }} />
            </details>
          ) : compact ? (
            <>
              <p className="text-small">{data.overview}</p>
              <details className="ai-full-summary">
                <summary className="min-h-11 cursor-pointer text-small font-semibold">
                  View full AI summary
                </summary>
                <SummarySections
                  data={{ ...data, missing: missingInformation(facts) }}
                />
              </details>
            </>
          ) : (
            <SummarySections
              data={{ ...data, missing: missingInformation(facts) }}
            />
          )}
        </div>
      )}
    </section>
  );
}
function SummarySections({ data }: { data: AIResults["summarise-report"] }) {
  return (
    <>
      {data.overview && (
        <>
          <h3 className="text-small font-semibold">Preparation overview</h3>
          <p className="text-small">{data.overview}</p>
        </>
      )}
      <div className="summary-insights">
        {[
          { title: "Key findings", items: data.findings, Icon: Lightbulb },
          {
            title: "Attention required",
            items: data.issues,
            Icon: ClipboardList,
          },
          {
            title: "Recommended next steps",
            items: data.steps,
            Icon: ListChecks,
          },
          {
            title: "Questions for supplier",
            items: data.supplierQuestions,
            Icon: MessagesSquare,
          },
          {
            title: "Questions for care team",
            items: data.careTeamQuestions,
            Icon: MessagesSquare,
          },
          {
            title: "Missing information · Recorded states",
            items: data.missing,
            Icon: CircleHelp,
          },
        ]
          .filter((s) => s.items.length)
          .map(({ title, items, Icon }) => (
            <section key={title}>
              <Icon size={19} aria-hidden />
              <Lines title={title} items={items} />
            </section>
          ))}
      </div>
    </>
  );
}
