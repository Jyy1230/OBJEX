"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Plan } from "../spatial/types";
import { equipmentReportPlan } from "../spatial/report-scope";
import { ReportSelector } from "../spatial/report-selector";
import { resolveEquipment } from "../spatial/store";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { useAI, useAIState } from "./use-ai";
import { Privacy } from "./shared";
import { publicPlan } from "./contracts";
import { confirmedObservations, equipmentFingerprint } from "./local";
import { useSessionState } from "../spatial/active-session";
import { useConfirm } from "@/components/ui/confirm-dialog";
export function AISummary({
  plan,
  equipmentId,
  compact = false,
  journey = false,
}: {
  plan: Plan;
  equipmentId?: string;
  compact?: boolean;
  journey?: boolean;
}) {
  const scoped = equipmentReportPlan(plan, equipmentId);
  if (!scoped || !equipmentId) return <ReportSelector plan={plan} ai />;
  return (
    <IndividualSummary
      key={equipmentId}
      fullPlan={plan}
      plan={scoped}
      id={equipmentId}
      compact={compact && !journey}
    />
  );
}
function IndividualSummary({
  fullPlan,
  plan,
  id,
  compact,
}: {
  fullPlan: Plan;
  plan: Plan;
  id: string;
  compact: boolean;
}) {
  const ai = useAI("summarise-report", id),
    local = useAIState(),
    item = resolveEquipment(plan, id)!;
  const [confirm, confirmDialog] = useConfirm();
  const [consent, setConsent] = useSessionState(
      `individual-summary:${id}:consent`,
      false,
    ),
    [generatedFor, setGeneratedFor] = useSessionState(
      `individual-summary:${id}:source`,
      "",
    );
  const fingerprint = equipmentFingerprint(fullPlan, local.state, id),
    saved = local.state.summaries?.[id];
  const generated =
    ai.data && generatedFor === fingerprint ? ai.data : undefined;
  const data =
    generated ?? (saved?.fingerprint === fingerprint ? saved.data : undefined);
  const Heading = compact ? "h2" : "h1";
  return (
    <section
      className={`individual-ai-summary ${compact ? "" : "panel"}`}
      aria-label={`${item.name} AI summary`}
    >
      {confirmDialog}
      <Heading
        className={compact ? "text-h2 font-semibold" : "text-h1 font-semibold"}
      >
        AI summary for {item.name}
      </Heading>
      <EquipmentThumbnail
        id={id}
        image={item.referenceImage}
        name={item.name}
        className="h-24 w-24"
      />
      <p>
        Only this equipment’s saved plan and confirmed observations are shared.
      </p>
      <Privacy concise checked={consent} onChange={setConsent} />
      <Button
        disabled={!consent || ai.busy}
        onClick={() => {
          setGeneratedFor(fingerprint);
          void ai.run({
            equipmentId: id,
            plan: publicPlan(plan, [id]),
            observations: confirmedObservations(plan, local.state),
          });
        }}
      >
        {ai.busy ? "Preparing summary…" : "Generate AI summary"}
      </Button>
      {ai.error && (
        <p role="alert">{ai.error} Your standard report is still available.</p>
      )}
      {saved && saved.fingerprint !== fingerprint && (
        <p role="status">
          Saved measurements or observations changed. Generate a new summary.
        </p>
      )}
      {data && (
        <section className="individual-summary-content">
          <p className="text-small text-accent">
            AI-assisted · Review required
          </p>
          <p>{data.overview}</p>
          {data.steps.length > 0 && (
            <>
              <h2>Next steps</h2>
              <ul>
                {data.steps.slice(0, 3).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}
          {data.findings.length > 0 && (
            <>
              <h2>Planning notes</h2>
              <ul>
                {data.findings.slice(0, 3).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
      {generated && (
        <Button
          variant="secondary"
          onClick={() =>
            local.save({
              ...local.state,
              summaries: {
                ...local.state.summaries,
                [id]: {
                  data: generated,
                  fingerprint,
                  model: ai.model,
                  createdAt: new Date().toISOString(),
                },
              },
            })
          }
        >
          Save summary to this report
        </Button>
      )}
      {saved && (
        <button
          className="secondary"
          aria-haspopup="dialog"
          onClick={async () => {
            if (
              await confirm({
                title: "Remove AI summary?",
                message: `The saved AI summary for ${item.name} will be deleted. Your plan and report are not affected.`,
                confirmLabel: "Remove summary",
              })
            ) {
              const summaries = { ...local.state.summaries };
              delete summaries[id];
              local.save({ ...local.state, summaries });
              ai.clear();
              setGeneratedFor("");
            }
          }}
        >
          Remove AI summary
        </button>
      )}
      {local.warning && <p role="alert">{local.warning}</p>}
      <Link
        className="secondary"
        href={`/report?equipment=${encodeURIComponent(id)}`}
      >
        View standard report
      </Link>
      <Link className="secondary" href="/my-plan">
        Back to My Plan
      </Link>
    </section>
  );
}
