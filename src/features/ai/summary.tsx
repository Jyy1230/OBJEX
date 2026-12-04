"use client";
import {
  ClipboardList,
  ListChecks,
  MessagesSquare,
  CircleHelp,
  Lightbulb,
} from "lucide-react";
import { planningFacts, missingInformation } from "../spatial/planning-facts";
import { FactCards } from "./fact-cards";
import { validateAIOutput } from "./validation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAI, useAIState } from "./use-ai";
import { Privacy, AIState, Lines } from "./shared";
import { publicPlan, type AIResults } from "./contracts";
import { confirmedObservations, reportFingerprint } from "./local";
import type { Plan } from "../spatial/types";
export function AISummary({
  plan,
  compact = false,
}: {
  plan: Plan;
  compact?: boolean;
}) {
  const ai = useAI("summarise-report"),
    local = useAIState();
  const [consent, setConsent] = useState(false),
    [source, setSource] = useState("");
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
