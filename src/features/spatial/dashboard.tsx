"use client";
import Link from "next/link";
import { Trash2, Pencil } from "lucide-react";
import { removeSavedEquipment } from "./report-scope";
import { useSearchParams } from "next/navigation";
import { usePlan } from "./use-plan";
import { resolveEquipment } from "./store";
import { checkedFootprint, fitStatus } from "./footprint";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Disclosure } from "../planning/visual-ui";
import { primaryActionClass } from "@/components/ui/button";
import { AISummary } from "../ai/summary";
import { ResetPlanAction } from "./reset-plan";
import { planningFacts } from "./planning-facts";
import { spacePath } from "./workflow";
import { contextPath } from "../planning/assets";
import { savedPlanPath } from "./session";
export function Dashboard() {
  const { plan, ready, update, warning } = usePlan(),
    q = useSearchParams();
  if (!ready) return <p role="status">Loading My Plan…</p>;
  const ids = plan.selected.filter((id) => resolveEquipment(plan, id));
  const counts = ids.map((id) => fitStatus(plan.measurements[id]));
  const issues = planningFacts(plan).issues;
  const focused =
    typeof q.get("equipment") === "string" && ids.includes(q.get("equipment")!)
      ? q.get("equipment")
      : null;
  if (q.get("view") === "summary")
    return (
      <AISummary
        plan={plan}
        equipmentId={q.get("equipment") ?? undefined}
        journey
      />
    );
  return (
    <div className="preparation-workflow simple-plan">
      <h1 className="text-h1 font-semibold">Your home care plan</h1>
      <p>Keep your equipment and space checks together.</p>
      <section className="plan-counts" aria-label="Saved equipment overview">
        <div>
          <strong>{ids.length}</strong>Saved items
        </div>
        <div>
          <strong>{counts.filter((s) => s === "Fits").length}</strong>Fit
        </div>
        <div>
          <strong>{counts.filter((s) => s === "Does not fit").length}</strong>Do
          not fit
        </div>
        <div>
          <strong>
            {
              counts.filter(
                (s) => s === "Not checked yet" || s === "Measurements needed",
              ).length
            }
          </strong>
          Awaiting a check
        </div>
      </section>
      {!ids.length && (
        <div className="panel">
          <p>No equipment saved yet.</p>
          <Link className={primaryActionClass} href="/equipment">
            Find equipment
          </Link>
        </div>
      )}
      {issues.length > 0 && (
        <Disclosure title={`Next steps (${issues.length})`}>
          {issues.map((i) => (
            <p key={i.id} className="plan-next-step">
              {i.text}
              <Link className="text-action" href={i.action.href}>
                {i.action.label}
              </Link>
            </p>
          ))}
        </Disclosure>
      )}
      <section className="simple-plan-items" aria-label="Saved equipment">
        {(focused && q.get("view") === "equipment" ? [focused] : ids).map(
          (id) => {
            const item = resolveEquipment(plan, id)!,
              m = plan.measurements[id],
              r = checkedFootprint(m),
              status = fitStatus(m);
            return (
              <article className="simple-plan-item" key={id}>
                <div className="simple-plan-item-heading">
                  <EquipmentThumbnail
                    id={id}
                    image={item.referenceImage}
                    name={item.name}
                    className="h-20 w-20"
                  />
                  <div>
                    <h2>{item.name}</h2>
                    <span
                      className={`fit-badge ${status === "Fits" ? "fit-yes" : status === "Does not fit" ? "fit-no" : "fit-missing"}`}
                    >
                      {status}
                    </span>
                    {plan.preferred === id && (
                      <p className="text-small text-accent">Preferred option</p>
                    )}
                  </div>
                </div>
                <button
                  className="plan-remove icon-button"
                  aria-label={`Remove equipment: ${item.name}`}
                  onClick={() => {
                    if (window.confirm(`Remove ${item.name} from My Plan?`))
                      update(removeSavedEquipment(plan, id));
                  }}
                >
                  <Trash2 size={20} aria-hidden />
                </button>
                {m?.width && m?.depth && (
                  <p className="plan-essential-size">
                    Equipment {m.width} × {m.depth} cm
                    {m.roomWidth && m.roomDepth ? (
                      <span>
                        Room {m.roomWidth} × {m.roomDepth} cm
                      </span>
                    ) : null}
                  </p>
                )}
                <div className="plan-card-actions">
                  <Link
                    className={primaryActionClass}
                    href={savedPlanPath(
                      spacePath(id, r ? "results" : "equipment"),
                    )}
                  >
                    {r ? "View result" : "Check your space"}
                  </Link>
                  <Link
                    className="secondary"
                    href={`/report?equipment=${encodeURIComponent(id)}`}
                  >
                    View report
                  </Link>
                </div>
                <div className="plan-card-secondary">
                  <Link
                    className="secondary"
                    href={savedPlanPath(spacePath(id))}
                  >
                    <Pencil size={16} aria-hidden />
                    Edit
                  </Link>
                  <Link
                    className="secondary"
                    href={contextPath("/compare", id)}
                  >
                    Compare
                  </Link>
                  {plan.preferred !== id && (
                    <button
                      className="secondary"
                      onClick={() => update({ ...plan, preferred: id })}
                    >
                      Set preferred
                    </button>
                  )}
                </div>
              </article>
            );
          },
        )}
      </section>
      {ids.length > 0 && (
        <div className="result-actions">
          <Link
            className={primaryActionClass}
            href={issues[0]?.action.href ?? "/equipment"}
          >
            Continue planning
          </Link>
          <Link className="secondary" href="/report">
            View preparation report
          </Link>
          <Link className="secondary" href="/my-plan?view=summary">
            Optional AI preparation summary
          </Link>
        </div>
      )}
      {warning && <p role="alert">{warning}</p>}

      <ResetPlanAction />
    </div>
  );
}

export { Dashboard as MyPlan };
