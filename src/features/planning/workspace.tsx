"use client";
import { Discovery } from "../ai/discovery";
import { usePlan } from "../spatial/use-plan";
import { useEffect, useState } from "react";
import Link from "next/link";
import { EquipmentCard } from "./equipment-card";
import {
  ArrowLeftRight,
  Ruler,
  Check,
  Upload,
  Plus,
  ClipboardList,
  DoorOpen,
} from "lucide-react";
import { EquipmentThumbnail } from "./equipment-thumbnail";
import { assetForEquipment, contextPath } from "./assets";
import { Metrics, Disclosure } from "./visual-ui";
import { Button } from "@/components/ui/button";
import { catalogueCalibrations } from "./calibration";
import { catalogueMeasurements } from "./default-measurements";
import { equipment, categories } from "./catalogue";
import { type PlanningMeasurements } from "./fit";

function dimension(value: unknown) {
  return typeof value === "number" && value > 0 && Number.isFinite(value)
    ? `${value} cm`
    : "Not entered";
}
function confirmedSizes(m: PlanningMeasurements | undefined) {
  return (
    m?.confirmed === true &&
    [m.width, m.depth].every(
      (n) => typeof n === "number" && Number.isFinite(n) && n > 0 && n <= 10000,
    )
  );
}

export function Catalogue() {
  const { plan, ready } = usePlan();
  const [category, setCategory] = useState("All");
  useEffect(() => {
    const category = new URLSearchParams(window.location.search).get(
      "category",
    );
    if (category && [...categories, "Other"].some((c) => c === category)) {
      const t = setTimeout(() => setCategory(category), 0);
      return () => clearTimeout(t);
    }
  }, []);
  return (
    <>
      <div className="page-intro">
        <h1 className="text-h1 font-semibold">Equipment</h1>
      </div>
      <div className="chip-strip" role="group" aria-label="Equipment category">
        {["All", ...categories, "Other"].map((c) => (
          <button
            key={c}
            className="chip"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <Discovery />
      <p className="mb-3 text-caption text-muted">
        Malaysian supplier research · 4 December 2026 · Indicative prices;
        confirm specifications and current quotations.
      </p>
      <div className="catalogue-grid">
        {equipment
          .filter((i) => category === "All" || i.category === category)
          .map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              src={assetForEquipment(item.id)!.illustration}
              confirmed={ready && confirmedSizes(plan.measurements[item.id])}
              modelAvailable={!!assetForEquipment(item.id)?.model}
            />
          ))}
      </div>
      {Object.values(plan.customEquipment).length > 0 && (
        <section className="mt-6">
          <h2 className="text-h3 font-semibold">Your custom equipment</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {Object.values(plan.customEquipment)
              .filter(
                (item) => category === "All" || item.category === category,
              )
              .map((item) => (
                <Link
                  className="panel"
                  href={contextPath("/equipment/custom", item.id)}
                  key={item.id}
                >
                  <EquipmentThumbnail
                    id={item.id}
                    image={item.referenceImage}
                    name={item.name}
                  />
                  <h3 className="mt-3 text-small font-semibold">{item.name}</h3>
                  <p className="mt-1 text-caption text-muted">
                    {item.category} · Your entry
                  </p>
                  <p className="mt-1 text-caption text-muted">
                    {confirmedSizes(plan.measurements[item.id])
                      ? "User-confirmed dimensions"
                      : "Dimensions unconfirmed"}
                  </p>
                </Link>
              ))}
          </div>
        </section>
      )}
      <div className="catalogue-actions">
        <Link href="/import" className="secondary catalogue-import">
          <Upload size={19} aria-hidden="true" />
          Import 3D Model
        </Link>
        <Link href="/equipment/custom" className="secondary">
          <Plus size={19} aria-hidden="true" />
          Add custom equipment
        </Link>
      </div>
      <Disclosure title="Research sources & limitations">
        <p>
          Supplier information is research, not a current quotation. Product
          visuals are labelled model renders or category placeholders. Confirm
          dimensions, source/date, prices and availability with your supplier
          before ordering.
        </p>
      </Disclosure>
    </>
  );
}
export function EquipmentActions({ id }: { id: string }) {
  const { plan, update, ready, warning, saved } = usePlan();
  const selected = plan.selected.includes(id);
  return (
    <div className="detail-actions mt-5">
      <div className="detail-main-actions">
        <Link
          href={`/space-fit?equipment=${id}`}
          className="action-button plan-equipment-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-accent px-3 text-small font-semibold text-white"
        >
          <Ruler size={16} />
          Plan with this equipment
        </Link>
        <Button
          variant="secondary"
          className="detail-add-plan"
          disabled={!ready || selected}
          onClick={() =>
            update({
              ...plan,
              selected: [...plan.selected, id],
              measurements: {
                ...plan.measurements,
                [id]: catalogueMeasurements(id, plan.measurements[id]),
              },
            })
          }
        >
          {selected ? <Check size={16} /> : <ClipboardList size={16} />}{" "}
          {selected ? "In My Plan" : "Add to My Plan"}
        </Button>
      </div>
      <div className="detail-secondary-actions">
        <Link href={`/compare?equipment=${id}`} className="secondary">
          <ArrowLeftRight size={17} aria-hidden="true" />
          <span>Compare options</span>
        </Link>
        <Link href={contextPath("/doorway", id)} className="secondary">
          <DoorOpen size={17} aria-hidden="true" />
          <span>Check doorway</span>
        </Link>
      </div>
      {saved > 0 && !warning && (
        <p
          key={saved}
          role="status"
          className="saved-feedback text-caption text-success"
        >
          Saved to My Plan
        </p>
      )}
      {warning && (
        <p role="alert" className="text-small text-error">
          {warning}
        </p>
      )}
    </div>
  );
}

export function EquipmentMeasurements({ id }: { id: string }) {
  const { plan, ready } = usePlan();
  const m = catalogueMeasurements(
    id,
    ready ? plan.measurements[id] : undefined,
  );
  return (
    <section className="my-4" aria-label="Physical equipment measurements">
      <h2 className="text-small font-semibold">Equipment size</h2>
      <Metrics
        values={[
          ["Width", dimension(m?.width)],
          ["Depth", dimension(m?.depth)],
          ["Height", dimension(m?.height)],
        ]}
      />
      {confirmedSizes(m) &&
        catalogueCalibrations[id] &&
        (Math.abs(
          (m.width ?? 0) - catalogueCalibrations[id].dimensions.x * 100,
        ) > 2 ||
          Math.abs(
            (m.depth ?? 0) - catalogueCalibrations[id].dimensions.z * 100,
          ) > 2 ||
          (m.height !== undefined &&
            Math.abs(m.height - catalogueCalibrations[id].dimensions.y * 100) >
              2)) && (
          <p className="safety-note">
            Your confirmed measurements differ from this catalogue model.
            Fixed-scale AR retains the configured model dimensions; verify
            physical fit separately.
          </p>
        )}
      <p className="text-caption text-muted">
        {confirmedSizes(m)
          ? "Width/depth user-confirmed; height is user-entered. Not independently verified."
          : "Supplier research or entered dimensions, unconfirmed. Review source and confirm before checking fit. Model geometry is separate."}
      </p>
    </section>
  );
}

export { SpaceCheck } from "../spatial/space-check";

export { Compare } from "../spatial/compare";
export { MyPlan } from "../spatial/dashboard";
