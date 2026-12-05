"use client";
import {
  sideText,
  purposeText,
  arrangementText,
  modeText,
} from "./control-copy";
import {
  PreparationProgress,
  PreparationIllustration,
  PlanEquipmentCard,
  PlanStatusSummary,
  PreparationIssueRow,
} from "./preparation-ui";
import { Disclosure } from "../planning/visual-ui";
import { ReportActions } from "./report-actions";
import { planningProgress } from "./readiness";
import { planningFacts } from "./planning-facts";
import { useAIState } from "../ai/use-ai";
import { findEquipment } from "../planning/catalogue";
import { assetForEquipment } from "../planning/assets";
import { ProductInfo } from "../planning/product-info";
import { Logo } from "@/components/brand/logo";
import { AISummary } from "../ai/summary";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePlan } from "./use-plan";
import { reportData, REPORT_LIMITATION } from "./report-data";
import { SpatialDiagram, DoorwayDiagram } from "./diagrams";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
export function PreparationReport() {
  const { plan, ready } = usePlan();
  const local = useAIState();
  useEffect(() => {
    const states = new Map<HTMLDetailsElement, boolean>();
    const before = () => {
      document
        .querySelectorAll<HTMLDetailsElement>(".preparation-report details")
        .forEach((d) => {
          states.set(d, d.open);
          d.open = true;
        });
    };
    const after = () => {
      states.forEach((open, d) => (d.open = open));
      states.clear();
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  const [createdAt, setCreatedAt] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setCreatedAt(new Date().toISOString()), 0);
    return () => clearTimeout(t);
  }, []);
  if (!ready || !createdAt)
    return <p role="status">Preparing your saved plan report…</p>;
  const data = reportData(plan, createdAt),
    progress = planningProgress(plan),
    facts = planningFacts(plan);
  const date = new Intl.DateTimeFormat("en-MY", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date(createdAt));
  return (
    <div className="preparation-workflow">
      <Link
        className="text-action preparation-back print-hidden"
        href="/my-plan"
      >
        ← Back to My Plan
      </Link>
      <article className="preparation-report">
        <header className="report-heading preparation-hero">
          <PreparationIllustration />
          <Logo className="brand-logo-report mb-4" />
          <h1 className="text-h1 font-semibold">
            Home care preparation report
          </h1>
          <p className="mt-2 text-small text-muted">
            Created {date} (Malaysia time)
          </p>
          <p className="mt-2 text-small">
            Preferred option: {data.preferred ?? "Not selected"}
          </p>
          <PreparationProgress
            completed={progress.completed}
            total={progress.total}
          />
        </header>
        <p className="safety-note my-4">{REPORT_LIMITATION}</p>
        <section className="preparation-section">
          <h2>Equipment summary</h2>
          {data.entries.map((e) => (
            <div className="report-equipment-summary" key={e.id}>
              <PlanEquipmentCard plan={plan} id={e.id} />
              <PlanStatusSummary plan={plan} id={e.id} />
            </div>
          ))}
        </section>
        <Disclosure title={`Unresolved items (${facts.issues.length})`}>
          {facts.issues.map((issue) => (
            <PreparationIssueRow key={issue.id} plan={plan} issue={issue} />
          ))}
          {!facts.issues.length && <p>None under the recorded criteria.</p>}
        </Disclosure>
        <Disclosure title="AI summary">
          <AISummary plan={plan} />
        </Disclosure>
        <Disclosure title="User-confirmed observations">
          {plan.selected.map((id) => (
            <section key={id}>
              <h3>{data.entries.find((e) => e.id === id)?.equipment.name}</h3>
              <ul>
                {(local.state.observations[id]?.items ?? []).map((text, i) => (
                  <li key={i}>{text}</li>
                ))}
              </ul>
              {!local.state.observations[id]?.items.length && (
                <p>No confirmed observations supplied.</p>
              )}
            </section>
          ))}
        </Disclosure>
        {data.scenario && (
          <Disclosure title="Equipment comparison & preferred options">
            <section className="report-block my-4">
              <h2 className="text-h3 font-semibold">
                Shared comparison criteria
              </h2>
              <p className="text-small">
                Room: {data.scenario.roomWidth ?? "Unknown"} ×{" "}
                {data.scenario.roomDepth ?? "Unknown"} cm ·{" "}
                {modeText(data.scenario.mode)} ·{" "}
                {data.scenario.orientation ?? "auto"} orientation rule
              </p>
              <p className="text-caption text-muted">
                Comparison uses these shared criteria. Individual checks below
                use their separately saved room inputs. Transport widths are never inferred.
              </p>
              <p>Preferred option: {data.preferred ?? "Not selected"}</p>
            </section>
          </Disclosure>
        )}
        {!data.entries.length ? (
          <p>
            No equipment is saved yet. Return to My Plan to select equipment.
          </p>
        ) : (
          <Disclosure title="Recorded measurements & sources · full planning details">
            {data.entries.map((e) => {
              const m = e.measurements,
                s = e.space;
              return (
                <section key={e.id} className="report-equipment my-6">
                  <div className="report-block flex items-center gap-4">
                    <EquipmentThumbnail
                      id={e.id}
                      image={e.equipment.referenceImage}
                      name={e.equipment.custom ? e.equipment.name : undefined}
                    />
                    <div>
                      <h2 className="text-h2 font-semibold">
                        {e.equipment.name}
                      </h2>
                      <ProductInfo id={e.id} />
                      <p className="text-small">
                        {e.equipment.category} ·{" "}
                        {e.equipment.custom
                          ? "Custom user entry"
                          : findEquipment(e.id)?.research
                            ? "Supplier research catalogue entry"
                            : "Legacy demonstration entry"}
                      </p>
                      <p className="text-caption text-muted">
                        {e.equipment.referenceImage
                          ? "Reference image — not an interactive model"
                          : e.equipment.custom
                            ? "No reference image"
                            : findEquipment(e.id)?.research
                              ? assetForEquipment(e.id)?.model
                                ? "Hi3D-generated model render — not supplier photography"
                                : "Category illustration — not this product"
                              : "Legacy conceptual illustration — not supplier photography"}
                      </p>
                    </div>
                  </div>
                  <table className="report-table mt-4 w-full text-small">
                    <tbody>
                      {[
                        [
                          "Physical dimensions",
                          `${m.width ?? "Unknown"} × ${m.depth ?? "Unknown"} × ${m.height ?? "Unknown"} cm`,
                        ],
                        [
                          "Measurement confirmation",
                          m.confirmed
                            ? "Width/depth user-confirmed; not independently verified"
                            : "Unconfirmed",
                        ],
                        [
                          "Measurement source / date",
                          `${m.source || "Not supplied"} / ${m.sourceDate || "Not supplied"}`,
                        ],
                        ["Supplier", e.equipment.supplier || "Not supplied"],
                        [
                          "Available floor",
                          `${m.roomWidth ?? "Unknown"} × ${m.roomDepth ?? "Unknown"} cm`,
                        ],
                        [
                          "Footprint",
                          s
                            ? s.footprintFits
                              ? "Fits"
                              : "Does not fit"
                            : "Measurements needed",
                        ],
                        [
                          "Selected extra space",
                          e.optional?.allowances === "na"
                            ? "Not applicable by user"
                            : s?.advanced
                              ? s.reviewed
                                ? s.allowanceFits
                                  ? "Fit"
                                  : "Do not fit"
                                : "Review required"
                              : "Equipment only",
                        ],
                        [
                          "Required overall size",
                          s
                            ? `${s.advanced && !s.reviewed ? "Provisional: " : ""}${s.requiredWidth} × ${s.requiredDepth} cm (${s.orientation})`
                            : "Unknown",
                        ],
                        [
                          "Total unused width / depth",
                          s
                            ? `${s.unusedWidth.toFixed(1)} / ${s.unusedDepth.toFixed(1)} cm; not guaranteed clearance per side`
                            : "Unknown",
                        ],
                      ].map(([label, value]) => (
                        <tr key={label}>
                          <th scope="row">{label}</th>
                          <td>{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {m.allowances && (
                    <table className="report-table mt-3 w-full text-small">
                      <caption className="text-left font-semibold">
                        Your selected extra space around equipment
                      </caption>
                      <thead>
                        <tr>
                          <th>Side</th>
                          <th>Value</th>
                          <th>What is this space for?</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(m.allowances).map(([side, a]) => (
                          <tr key={side}>
                            <th scope="row">{sideText(side)}</th>
                            <td>{a.value ?? "Missing"} cm</td>
                            <td>{purposeText(a.purpose)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {s && (
                    <div className="report-diagram report-block">
                      <SpatialDiagram m={m} r={s} id={e.equipment.category} />
                    </div>
                  )}
                  <section className="report-block mt-4">
                    <h3 className="text-h3 font-semibold">Doorway check</h3>
                    <p className="my-2 text-small">
                      {e.optional?.doorway === "na"
                        ? "Not applicable by user"
                        : e.door.state}{" "}
                      · Remaining total width:{" "}
                      {e.door.remaining !== null
                        ? `${e.door.remaining} cm`
                        : "Unknown"}
                    </p>
                    <p className="text-small">
                      Opening: {e.doorway?.doorwayWidth ?? "Unknown"} cm ·
                      Transport: {e.doorway?.transportWidth ?? "Unknown"} cm ·
                      Extra: {e.doorway?.extra ?? 0} cm · Transport arrangement:{" "}
                      {arrangementText(e.doorway?.configuration)}
                    </p>
                    {e.doorway && <DoorwayDiagram input={e.doorway} />}
                    <p className="text-caption text-muted">
                      Preliminary straight-width check only; not a
                      delivery-route guarantee.
                    </p>
                  </section>
                  <section className="report-block mt-4">
                    <h3 className="text-h3 font-semibold">
                      Preparation checklist
                    </h3>
                    <ul className="mt-2 space-y-1 text-small">
                      {e.steps.map((step) => (
                        <li key={step.id}>
                          {step.state === "complete"
                            ? "[Recorded]"
                            : step.state === "na"
                              ? "[N/A]"
                              : "[Pending]"}{" "}
                          {step.label} — {step.kind}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-small">
                      <strong>Remaining action:</strong> {e.next}
                    </p>
                  </section>
                  <section className="report-block mt-4">
                    <h3 className="text-small font-semibold">User notes</h3>
                    <p className="mt-1 whitespace-pre-wrap break-words text-small">
                      {e.equipment.notes || "None supplied"}
                    </p>
                  </section>
                </section>
              );
            })}
          </Disclosure>
        )}
        {data.legacyChecklist.length > 0 && (
          <section className="report-block my-5">
            <h2 className="text-h3 font-semibold">
              Earlier saved checklist answers
            </h2>
            <ul className="mt-2 list-disc pl-5 text-small">
              {data.legacyChecklist.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p className="text-caption text-muted">
              Preserved legacy confirmations are not independent measurement
              verification.
            </p>
          </section>
        )}
        <footer className="report-footer border-t border-border pt-4 text-caption text-muted">
          {REPORT_LIMITATION} No report data is automatically transmitted to
          suppliers, clinicians or third parties.
        </footer>
      </article>
      <ReportActions plan={plan} print />
      <p className="text-caption text-muted print-hidden">
        Download is a text summary. Use Print / Save as PDF for the complete
        printable report.
      </p>
      <Link className="secondary w-full print-hidden" href="/my-plan">
        Back to My Plan
      </Link>
    </div>
  );
}
