"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePlan } from "./use-plan";
import { reportData, REPORT_LIMITATION } from "./report-data";
import { ReportActions } from "./report-actions";
import { Logo } from "@/components/brand/logo";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { ProductInfo } from "../planning/product-info";
import { basis, spaceSentence } from "./footprint";
import { SpatialDiagram } from "./diagrams";
import { AISummary } from "../ai/summary";
export function PreparationReport() {
  const { plan, ready } = usePlan(),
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
  if (!ready || !createdAt) return <p role="status">Preparing your report…</p>;
  const data = reportData(plan, createdAt);
  return (
    <div className="preparation-workflow">
      <Link className="text-action print-hidden" href="/my-plan">
        Back to My Plan
      </Link>
      <article className="preparation-report">
        <header className="report-heading">
          <Logo className="brand-logo-report" />
          <h1 className="text-h1 font-semibold">
            Home care preparation report
          </h1>
          <p>
            {data.entries.length} equipment items · Preferred:{" "}
            {data.preferred ?? "Not selected"}
          </p>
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
              <p>
                Run a new footprint check. Earlier records have been retained
                without being relabelled as current results.
              </p>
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
        <p>{REPORT_LIMITATION}</p>
        <p>Confirm delivery and assembly requirements with your supplier.</p>
      </article>
      <ReportActions plan={plan} print />
      <details className="print-hidden">
        <summary>Optional AI preparation summary</summary>
        <AISummary plan={plan} compact />
      </details>
    </div>
  );
}
