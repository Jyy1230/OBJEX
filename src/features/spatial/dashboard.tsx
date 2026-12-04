"use client";
import { savedPlanPath } from "./session";
import { ResetPlanAction } from "./reset-plan";
import { useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Box,
  MoreHorizontal,
} from "lucide-react";
import { primaryActionClass } from "@/components/ui/button";
import { Disclosure } from "../planning/visual-ui";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { assetForEquipment, contextPath } from "../planning/assets";
import { ProductInfo } from "../planning/product-info";
import { AISummary } from "../ai/summary";
import { usePlan } from "./use-plan";
import { resolveEquipment } from "./store";
import { planningProgress, readiness, legacyChecks } from "./readiness";
import { planningFacts } from "./planning-facts";
import { useEquipmentId } from "./ui";
import { ResumeSpaceCheck } from "./resume-space-check";
import { ReportActions } from "./report-actions";
import {
  PreparationProgress,
  PreparationIllustration,
  PlanEquipmentCard,
  PlanStatusSummary,
  PreparationIssueRow,
  preparationPath,
  preparationIssueHref,
  preparationStepHref,
} from "./preparation-ui";
export function MyPlan() {
  const router = useRouter();
  const { plan, ready, update, warning, saved } = usePlan(),
    q = useSearchParams(),
    [id] = useEquipmentId(plan),
    heading = useRef<HTMLHeadingElement>(null);
  const view = ["issues", "equipment", "checklist", "ai"].includes(
    q.get("view") ?? "",
  )
    ? q.get("view")!
    : "dashboard";
  const progress = planningProgress(plan),
    facts = planningFacts(plan),
    e = readiness(plan, id),
    item = e.equipment,
    m = plan.measurements[id] ?? {};
  useEffect(() => {
    const t = setTimeout(
      () => heading.current?.focus({ preventScroll: true }),
      0,
    );
    return () => clearTimeout(t);
  }, [view, id]);
  useEffect(() => {
    const legacyId = window.location.hash.match(/^#preparation-(.+)$/)?.[1];
    if (!q.get("view") && legacyId && resolveEquipment(plan, legacyId))
      window.history.replaceState(
        null,
        "",
        preparationPath("checklist", legacyId),
      );
  }, [plan, q]);
  const firstIssue = facts.issues[0],
    next = firstIssue
      ? preparationIssueHref(firstIssue)
      : plan.selected[0]
        ? preparationPath("checklist", plan.selected[0])
        : "/equipment";
  if (!ready) return <p role="status">Loading your plan…</p>;
  const back = (
    <Link className="secondary" href="/my-plan">
      Back to My Plan
    </Link>
  );
  const title =
    view === "issues"
      ? "Needs attention"
      : view === "equipment"
        ? "Your equipment"
        : view === "checklist"
          ? "Preparation checklist"
          : view === "ai"
            ? "AI preparation summary"
            : "Your home care plan";
  return (
    <div className="preparation-workflow">
      {view !== "dashboard" && (
        <Link className="text-action preparation-back" href="/my-plan">
          <ArrowLeft size={20} aria-hidden />
          Back to My Plan
        </Link>
      )}
      {view === "dashboard" ? (
        <>
          <header className="preparation-hero">
            <PreparationIllustration />
            <h1 ref={heading} tabIndex={-1}>
              Your home care plan
            </h1>
            <p>Keep track of what’s left to prepare.</p>
            <PreparationProgress
              completed={progress.completed}
              total={progress.total}
            />
          </header>
          {facts.issues.length > 0 ? (
            <section className="preparation-section">
              <div className="preparation-section-heading">
                <h2>Needs attention</h2>
                <span className="preparation-badge">
                  {facts.issues.length} items
                </span>
              </div>
              {facts.entries
                .filter((entry) => entry.issues.length)
                .slice(0, 2)
                .map((entry) => entry.issues[0])
                .map((issue) => (
                  <div className="preparation-attention-preview" key={issue.id}>
                    <EquipmentThumbnail
                      id={issue.equipmentId}
                      image={
                        resolveEquipment(plan, issue.equipmentId)
                          ?.referenceImage
                      }
                      name={resolveEquipment(plan, issue.equipmentId)?.name}
                      className="h-16 w-16"
                    />
                    <PreparationIssueRow plan={plan} issue={issue} />
                  </div>
                ))}
              <Link
                className="secondary w-full"
                href={preparationPath("issues")}
              >
                View all issues
              </Link>
            </section>
          ) : progress.entries.length > 0 ? (
            <p className="preferred-confirmation">
              <CheckCircle2 size={20} aria-hidden />
              No unresolved planning items under the recorded criteria. This is
              not safety clearance.
            </p>
          ) : null}
          <section className="preparation-section">
            <h2>Your equipment</h2>
            {!progress.entries.length ? (
              <div className="preparation-empty">
                <Box size={42} aria-hidden />
                <h3>Start with one piece of equipment.</h3>
                <p>
                  Choose an example, or add your own measured equipment. No 3D
                  model is needed.
                </p>
                <Link className={primaryActionClass} href="/equipment">
                  Explore equipment
                </Link>
                <Link className="secondary" href="/equipment/custom?new=true">
                  Add custom equipment
                </Link>
              </div>
            ) : (
              progress.entries.map((e) => (
                <PlanEquipmentCard
                  plan={plan}
                  id={e.equipment!.id}
                  key={e.equipment!.id}
                />
              ))
            )}
          </section>
          {progress.entries.length > 0 && (
            <Link
              className={primaryActionClass + " preparation-primary"}
              href={next}
            >
              Continue planning
              <ChevronRight size={19} aria-hidden />
            </Link>
          )}
          <section className="preparation-section preparation-entry-links">
            <Link href={preparationPath("ai")}>
              <PreparationIllustration />
              <span>
                <strong>Get a clearer next-step plan</strong>
                <span>Optional AI preparation summary</span>
              </span>
              <ChevronRight size={20} aria-hidden />
            </Link>
            <Link href="/report">
              <Box size={28} aria-hidden />
              <span>
                <strong>View preparation report</strong>
                <span>Available without AI</span>
              </span>
              <ChevronRight size={20} aria-hidden />
            </Link>
          </section>
          <ResetPlanAction />
          <Disclosure title="Export & earlier saved checklist answers">
            <ReportActions plan={plan} />
            <p>
              Earlier confirmations are preserved; they do not replace measured
              dimensions or doorway checks.
            </p>
            {legacyChecks.map((c) => (
              <label key={c} className="workflow-confirm">
                <input
                  type="checkbox"
                  checked={plan.checklist.includes(c)}
                  onChange={(event) =>
                    update({
                      ...plan,
                      checklist: event.target.checked
                        ? [...plan.checklist, c]
                        : plan.checklist.filter((x) => x !== c),
                    })
                  }
                />
                {c}
              </label>
            ))}
          </Disclosure>
        </>
      ) : (
        <>
          <h1
            ref={heading}
            tabIndex={-1}
            className={view === "ai" ? "sr-only" : undefined}
          >
            {title}
          </h1>
          {view === "ai" ? (
            <AISummary plan={plan} journey />
          ) : view === "issues" ? (
            <>
              <p>
                {facts.issues.length} items to review for your home care setup.
              </p>
              {facts.entries
                .filter((entry) => entry.issues.length)
                .map((entry) => (
                  <section className="preparation-issue-group" key={entry.id}>
                    <header>
                      <EquipmentThumbnail
                        id={entry.id}
                        image={resolveEquipment(plan, entry.id)?.referenceImage}
                        name={entry.name}
                        className="h-20 w-20"
                      />
                      <div>
                        <h2>{entry.name}</h2>
                        <p>{entry.issues.length} items need attention</p>
                      </div>
                    </header>
                    {entry.issues.map((issue) => (
                      <PreparationIssueRow
                        key={issue.id}
                        plan={plan}
                        issue={issue}
                      />
                    ))}
                  </section>
                ))}
              {firstIssue ? (
                <Link
                  className={primaryActionClass + " preparation-primary"}
                  href={preparationIssueHref(firstIssue)}
                >
                  Review next issue
                </Link>
              ) : (
                <p>No unresolved issues under the recorded criteria.</p>
              )}
              {back}
            </>
          ) : !item || !plan.selected.includes(id) ? (
            <>
              <p>Choose equipment saved in My Plan on this device.</p>
              {back}
            </>
          ) : view === "equipment" ? (
            <>
              <EquipmentThumbnail
                id={id}
                image={item.referenceImage}
                name={item.name}
                className="preparation-detail-image"
              />
              <h2>{item.name}</h2>
              <ProductInfo id={id} compact />
              <div className="preparation-badges">
                <span className="preparation-badge">{e.status}</span>
                {plan.preferred === id && (
                  <span className="preparation-badge badge-checked">
                    Preferred option
                  </span>
                )}
              </div>
              <dl className="comparison-dimensions">
                {(["width", "depth", "height"] as const).map((k) => (
                  <div key={k}>
                    <dt>{k[0].toUpperCase() + k.slice(1)}</dt>
                    <dd>
                      {m[k] ?? "—"}
                      {m[k] !== undefined ? " cm" : ""}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-caption text-muted">
                {m.confirmed
                  ? "Width/depth user-confirmed, not independently verified."
                  : "Measurements missing or unconfirmed."}{" "}
                AR preview size is not a measurement.
              </p>
              <PlanStatusSummary plan={plan} id={id} />
              <Link
                className="preparation-issue-row"
                href={contextPath(
                  assetForEquipment(id)?.model ? "/preview" : "/import",
                  id,
                )}
              >
                <Box size={21} aria-hidden />
                <span>
                  <strong>
                    {assetForEquipment(id)?.model
                      ? "View 3D model"
                      : "Import matching model"}
                  </strong>
                  <span>
                    {assetForEquipment(id)?.model
                      ? "Matching model available; verify physical dimensions."
                      : "No stored matching model. GLB import is optional."}
                  </span>
                </span>
                <ChevronRight size={19} aria-hidden />
              </Link>
              <Link
                className="preparation-issue-row"
                href={preparationPath("checklist", id)}
              >
                <CheckCircle2 size={21} aria-hidden />
                <span>
                  <strong>Preparation checklist</strong>
                  <span>
                    {e.completed} of {e.total} steps handled
                  </span>
                </span>
                <ChevronRight size={19} aria-hidden />
              </Link>
              <section className="preparation-next">
                <h2>Next planning step</h2>
                {facts.entries.find((x) => x.id === id)?.issues[0] ? (
                  <PreparationIssueRow
                    plan={plan}
                    issue={facts.entries.find((x) => x.id === id)!.issues[0]}
                  />
                ) : (
                  <p>Review your preparation checklist and report.</p>
                )}
                <Link
                  className={primaryActionClass + " preparation-primary"}
                  href={
                    facts.entries.find((x) => x.id === id)?.issues[0]
                      ? preparationIssueHref(
                          facts.entries.find((x) => x.id === id)!.issues[0],
                        )
                      : preparationPath("checklist", id)
                  }
                >
                  Continue next step
                </Link>
                <Link
                  className="secondary"
                  href={savedPlanPath(contextPath("/doorway", id))}
                >
                  Check doorway
                </Link>
              </section>
              <div className="preparation-secondary-links">
                <Link
                  className="text-action"
                  href={savedPlanPath(contextPath("/compare", id))}
                >
                  Compare options
                </Link>
                <Link
                  className="text-action"
                  href={savedPlanPath(contextPath("/space-fit", id))}
                >
                  Edit measurements
                </Link>
                <ResumeSpaceCheck id={id} saved={m} />
              </div>
              <Disclosure title="Equipment details & actions">
                <MoreHorizontal size={20} aria-hidden />
                <p>
                  Source: {m.source || "Not supplied"} ·{" "}
                  {m.sourceDate || "Date not supplied"}
                </p>
                <p>Supplier: {item.supplier || "Not supplied"}</p>
                <p className="whitespace-pre-wrap">
                  {item.notes || "No preparation notes supplied."}
                </p>
                {item.custom && id !== "custom" && (
                  <Link
                    className="secondary"
                    href={contextPath("/equipment/custom", id)}
                  >
                    Edit equipment & notes
                  </Link>
                )}
                <button
                  className="preparation-remove"
                  onClick={() => {
                    if (
                      update({
                        ...plan,
                        selected: plan.selected.filter((x) => x !== id),
                        preferred:
                          plan.preferred === id ? undefined : plan.preferred,
                      })
                    )
                      router.push("/my-plan");
                  }}
                >
                  Remove from plan
                </button>
              </Disclosure>
              {back}
            </>
          ) : (
            <>
              <div className="preparation-checklist-heading">
                <EquipmentThumbnail
                  id={id}
                  image={item.referenceImage}
                  name={item.name}
                  className="h-24 w-24"
                />
                <h2>{item.name}</h2>
                <ProductInfo id={id} compact />
              </div>
              <PreparationProgress
                completed={e.completed}
                total={e.total}
                label="Equipment preparation progress"
              />
              {(["handled", "todo"] as const).map((group) => (
                <section className="preparation-checklist-group" key={group}>
                  <h2>
                    {group === "handled" ? "Handled" : "To do"} (
                    {
                      e.steps.filter(
                        (s) =>
                          (s.state !== "pending") === (group === "handled"),
                      ).length
                    }
                    )
                  </h2>
                  <ul>
                    {e.steps
                      .filter(
                        (s) =>
                          (s.state !== "pending") === (group === "handled"),
                      )
                      .map((step) => (
                        <li id={"step-" + step.id} key={step.id}>
                          {step.kind === "manual" ? (
                            <label className="workflow-confirm">
                              <input
                                type="checkbox"
                                checked={step.state === "complete"}
                                onChange={(event) =>
                                  update({
                                    ...plan,
                                    preparation: {
                                      ...plan.preparation,
                                      [id]: {
                                        ...plan.preparation[id],
                                        [step.id]: event.target.checked,
                                      },
                                    },
                                  })
                                }
                              />
                              <span>
                                {step.label}
                                <small>Manual confirmation</small>
                              </span>
                            </label>
                          ) : (
                            <div className="preparation-recorded-step">
                              {step.state === "pending" ? (
                                <Circle size={20} aria-hidden />
                              ) : (
                                <CheckCircle2 size={20} aria-hidden />
                              )}
                              <span>
                                {step.label}
                                <small>
                                  {step.state === "na"
                                    ? "Not applicable · optional"
                                    : step.kind === "automatic"
                                      ? "Automatic from saved inputs"
                                      : step.state === "complete"
                                        ? "Recorded · optional"
                                        : "Pending · optional"}
                                </small>
                              </span>
                            </div>
                          )}
                          {step.state === "pending" &&
                            step.kind !== "manual" && (
                              <Link
                                className="text-action"
                                href={preparationStepHref(id, step.id)}
                              >
                                {step.action}
                              </Link>
                            )}
                          {step.kind === "optional" && (
                            <button
                              className="text-action"
                              onClick={() => {
                                const flags = { ...plan.optional[id] },
                                  key = step.id as "doorway" | "allowances";
                                if (flags[key] === "na") delete flags[key];
                                else flags[key] = "na";
                                update({
                                  ...plan,
                                  optional: { ...plan.optional, [id]: flags },
                                });
                              }}
                            >
                              {plan.optional[id]?.[
                                step.id as "doorway" | "allowances"
                              ] === "na"
                                ? "Restore optional step"
                                : "Mark not applicable"}
                            </button>
                          )}
                        </li>
                      ))}
                  </ul>
                </section>
              ))}
              <p className="text-caption text-muted">
                Automatically recorded steps require validated inputs. AR is
                optional and is not part of the checklist.
              </p>
              <Link
                className={primaryActionClass + " preparation-primary"}
                href={
                  facts.entries.find((x) => x.id === id)?.issues[0]
                    ? preparationIssueHref(
                        facts.entries.find((x) => x.id === id)!.issues[0],
                      )
                    : e.steps.find((s) => s.state === "pending")
                      ? preparationStepHref(
                          id,
                          e.steps.find((s) => s.state === "pending")!.id,
                        )
                      : "/report"
                }
              >
                Continue next step
              </Link>
              {back}
            </>
          )}
        </>
      )}
      {saved > 0 && !warning && (
        <p role="status" className="saved-feedback text-success">
          Plan saved on this device
        </p>
      )}
      {warning && (
        <p role="alert" className="text-error">
          {warning}
        </p>
      )}
      <p className="preparation-limitation">
        Planning support only, not clinical readiness or safety clearance.
        Private to this browser; GLB files and credentials are not stored in My
        Plan.
      </p>
    </div>
  );
}
