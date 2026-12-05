"use client";
import { useSearchParams } from "next/navigation";
import { ReportSelector } from "./report-selector";
import { equipmentReportPlan, reportFileStem } from "./report-scope";
import { useEffect, useState } from "react";
import Link from "next/link";
import { resolveEquipment } from "./store";
import { usePlan } from "./use-plan";
import { reportData, REPORT_LIMITATION } from "./report-data";
import { ReportActions } from "./report-actions";
import { EquipmentPrintReport } from "./equipment-print-report";
import { Logo } from "@/components/brand/logo";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { ProductInfo } from "../planning/product-info";
import { basis, spaceSentence } from "./footprint";
import { SpatialDiagram } from "./diagrams";
import { useAIState } from "../ai/use-ai";
import { equipmentFingerprint } from "../ai/local";
import { AISummary } from "../ai/summary";
export function PreparationReport() {
  const { plan: fullPlan, ready } = usePlan(),
    id = useSearchParams().get("equipment") ?? undefined,
    plan = equipmentReportPlan(fullPlan, id),
    [createdAt, setCreatedAt] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setCreatedAt(new Date().toISOString()), 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const states = new Map<HTMLDetailsElement, boolean>();
    const before = () =>
      document
        .querySelectorAll<HTMLDetailsElement>(".preparation-report details")
        .forEach((d) => {
          states.set(d, d.open);
          d.open = true;
        });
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
  const reportName = plan && id ? resolveEquipment(plan, id)?.name : undefined;
  const local = useAIState();
  useEffect(() => {
    if (!reportName || !id) return;
    const title = document.querySelector("title");
    if (!title) return;
    const previous = title.textContent ?? "";
    title.replaceChildren(
      document.createTextNode(reportFileStem(reportName, id)),
    );
    return () => title.replaceChildren(document.createTextNode(previous));
  }, [reportName, id]);
  if (!ready || !createdAt) return <p role="status">Preparing your report…</p>;
  if (!plan) return <ReportSelector plan={fullPlan} />;
  const data = reportData(plan, createdAt, id);
  return (
    <div className="preparation-workflow">
      <Link className="text-action print-hidden" href="/my-plan">
        Back to My Plan
      </Link>
      <article className="preparation-report">
        <header className="report-heading">
          <Logo className="brand-logo-report" />
          <h1 className="text-h1 font-semibold">
            {data.entries[0].equipment.name} report
          </h1>

          <p className="text-small">
            {new Intl.DateTimeFormat("en-MY", {
              dateStyle: "long",
              timeZone: "Asia/Kuala_Lumpur",
            }).format(new Date(createdAt))}
          </p>
        </header>
        {data.entries.map((e) => (
          <section className="simple-plan-item report-item" key={e.id}>
            <div className="simple-plan-item-heading">
              <EquipmentThumbnail
                id={e.id}
                image={e.equipment.referenceImage}
                name={e.equipment.name}
                className="h-24 w-24"
              />
              <div>
                <h2>{e.equipment.name}</h2>
                <strong
                  className={`fit-badge ${e.status === "Fits" ? "fit-yes" : e.status === "Does not fit" ? "fit-no" : "fit-missing"}`}
                >
                  {e.status}
                </strong>
                {plan.preferred === e.id && <p>Preferred option</p>}
              </div>
            </div>
            <p>
              Equipment: {e.measurements.width ?? "—"} ×{" "}
              {e.measurements.depth ?? "—"} cm (width × length)
            </p>
            {typeof e.measurements.height === "number" && (
              <p>Height: {e.measurements.height} cm</p>
            )}
            <p>
              Room: {e.measurements.roomWidth ?? "—"} ×{" "}
              {e.measurements.roomDepth ?? "—"} cm
            </p>
            {e.space ? (
              <>
                <p>{spaceSentence(e.space)}</p>
                <SpatialDiagram
                  compact
                  id={e.id}
                  m={e.measurements}
                  r={e.space}
                />
              </>
            ) : (
              <p>Check your saved dimensions to see a result.</p>
            )}
            <p>Next step: {e.next}</p>
            <details>
              <summary>Measurements, sources & supplier</summary>
              <p>{basis(e.measurements)}</p>
              <p>Source: {e.measurements.source ?? "Not supplied"}</p>
              <p>Source date: {e.measurements.sourceDate ?? "Not supplied"}</p>
              <ProductInfo id={e.id} compact />
            </details>
          </section>
        ))}
        {id &&
          local.state.summaries?.[id]?.fingerprint ===
            equipmentFingerprint(fullPlan, local.state, id) && (
            <section className="report-ai-summary">
              <h2>AI preparation summary</h2>
              <p>{local.state.summaries[id].data.overview}</p>
              <ul>
                {local.state.summaries[id].data.steps.slice(0, 3).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <p>AI-assisted · Review required</p>
            </section>
          )}
        <p>{REPORT_LIMITATION}</p>
      </article>
      <EquipmentPrintReport
        data={data}
        summary={
          id &&
          local.state.summaries?.[id]?.fingerprint ===
            equipmentFingerprint(fullPlan, local.state, id)
            ? local.state.summaries[id].data
            : undefined
        }
      />
      <ReportActions key={id} plan={plan} equipmentId={id} print />
      <details className="print-hidden">
        <summary>Optional AI preparation summary</summary>
        <AISummary plan={fullPlan} equipmentId={id} compact />
      </details>
    </div>
  );
}
