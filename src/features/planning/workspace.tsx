"use client";
import { Discovery } from "../ai/discovery";
import { usePlan } from "../spatial/use-plan";
import { useEffect, useState } from "react";
import Link from "next/link";
import { categoryIcon } from "./category-icon";
import { EquipmentCard } from "./equipment-card";
import { ArrowLeftRight, Ruler, Plus } from "lucide-react";
import { EquipmentThumbnail } from "./equipment-thumbnail";
import { assetForEquipment, contextPath } from "./assets";
import { Metrics } from "./visual-ui";
import { primaryActionClass } from "@/components/ui/button";
import { SupplierAction } from "./supplier-action";
import { supplierUrlForEquipment } from "./supplier-url";
import { savedPlanPath } from "../spatial/session";
import { catalogueCalibrations } from "./calibration";
import { catalogueMeasurements } from "./default-measurements";
import { equipment, categories } from "./catalogue";
import { type PlanningMeasurements } from "./fit";

function dimension(value: unknown) {
  return typeof value === "number" && value > 0 && Number.isFinite(value)
    ? `${value} cm`
    : "—";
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
      <div className="page-intro flex items-center justify-between gap-3">
        <h1 className="text-h1 font-semibold">Equipment</h1>
        <Link
          href="/equipment/custom?new=true"
          className="plan-add"
          aria-label="Add your own equipment"
          title="Add your own equipment"
        >
          <Plus size={19} strokeWidth={1.8} aria-hidden />
          Add
        </Link>
      </div>
      <div className="chip-strip" role="group" aria-label="Equipment category">
        {[
          "All",
          ...categories,
          ...(Object.values(plan.customEquipment).some(
            (item) => item.category === "Other",
          )
            ? ["Other"]
            : []),
        ].map((c) => (
          <button
            key={c}
            className="chip"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {(() => {
              const Icon = categoryIcon(c);
              return <Icon size={17} strokeWidth={1.8} aria-hidden />;
            })()}
            {c}
          </button>
        ))}
      </div>
      <Discovery />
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
    </>
  );
}
export function EquipmentActions({ id }: { id: string }) {
  const { plan } = usePlan();
  const path = contextPath("/space-fit", id);
  const name = equipment.find((item) => item.id === id)?.name ?? "equipment";
  return (
    <div className="equipment-detail-actions">
      <Link
        className={primaryActionClass + " equipment-check-action"}
        href={plan.selected.includes(id) ? savedPlanPath(path) : path}
      >
        <Ruler size={20} aria-hidden />
        Check if it fits
      </Link>
      <div
        className={`equipment-secondary-actions ${supplierUrlForEquipment(id) ? "has-supplier" : ""}`}
      >
        <Link href={contextPath("/compare", id)} className="secondary">
          <ArrowLeftRight size={20} aria-hidden />
          <span>Compare</span>
        </Link>
        <SupplierAction id={id} name={name} />
      </div>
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
          ["Length", dimension(m?.depth)],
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
            Your measurements differ from the model preview.
          </p>
        )}
    </section>
  );
}

export { SpaceCheck } from "../spatial/space-check";

export { Compare } from "../spatial/compare";
export { MyPlan } from "../spatial/dashboard";
