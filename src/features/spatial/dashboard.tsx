"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { usePlan } from "./use-plan";
import { resolveEquipment } from "./store";
import { checkedFootprint, fitStatus, spaceSentence } from "./footprint";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { ProductInfo } from "../planning/product-info";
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
  if (q.get("view") === "summary") return <AISummary plan={plan} journey />;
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
                {r && <p className="text-small">{spaceSentence(r)}</p>}
                <Link
                  className="secondary"
                  href={savedPlanPath(
                    spacePath(id, r ? "results" : "equipment"),
                  )}
                >
                  {r ? "View space check" : "View details & edit"}
                </Link>
                <Disclosure title="Product details & plan actions">
                  <ProductInfo id={id} compact />
                  <Link
                    className="text-action"
                    href={contextPath("/compare", id)}
                  >
                    Compare equipment
                  </Link>
                  <button
                    className="text-action"
                    onClick={() => update({ ...plan, preferred: id })}
                  >
                    Choose as preferred option
                  </button>
                  <button
                    className="text-action"
                    onClick={() =>
                      update({
                        ...plan,
                        selected: plan.selected.filter((x) => x !== id),
                        preferred:
                          plan.preferred === id ? undefined : plan.preferred,
                      })
                    }
                  >
                    Remove from My Plan
                  </button>
                </Disclosure>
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
      <p className="text-small text-muted">
        Based on your dimensions. Confirm suitability with your supplier or care
        team.
      </p>
      <ResetPlanAction />
    </div>
  );
}

export { Dashboard as MyPlan };
