import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  DoorOpen,
  Ruler,
  ArrowRight,
} from "lucide-react";
import type { Plan } from "./types";
import { safePlanning, checkDoorway } from "./engine";
import { resolveEquipment } from "./store";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { contextPath } from "../planning/assets";
import { SpatialDiagram } from "./diagrams";
import { DoorMeasurementGuide } from "./planning-visuals";
import { planningFacts, missingInformation } from "./planning-facts";
import { displayCm, type SpaceStep } from "./workflow";
export function PlanningSummary({
  plan,
  id,
  onEdit,
}: {
  plan: Plan;
  id: string;
  onEdit: (s: SpaceStep) => void;
}) {
  const item = resolveEquipment(plan, id)!,
    m = plan.measurements[id],
    space = safePlanning(m),
    door = checkDoorway(plan.doorways[id]),
    na = plan.optional[id]?.doorway === "na",
    missing = missingInformation(planningFacts(plan, { id }));
  return (
    <section
      className="planning-result-summary"
      aria-label="Saved planning results"
    >
      <p className="workflow-description">
        Calculated from your saved equipment, room and doorway measurements.
      </p>
      <div className="workflow-equipment">
        <EquipmentThumbnail
          id={id}
          image={item.referenceImage}
          name={item.name}
          className="h-20 w-20"
        />
        <div>
          <h2 className="font-semibold">{item.name}</h2>
          <p className="text-small">
            {m?.width ?? "—"} × {m?.depth ?? "—"} cm · Width × depth
          </p>
          <p className="text-caption text-muted">
            {m?.confirmed
              ? "User-confirmed, not independently verified"
              : "Physical size unconfirmed"}
          </p>
        </div>
      </div>
      <article
        className={`summary-result-card ${space?.footprintFits ? "summary-positive" : "summary-attention"}`}
      >
        <div className="summary-visual">
          {space ? (
            <SpatialDiagram compact m={m} r={space} id={item.category} />
          ) : (
            <Ruler size={40} aria-hidden />
          )}
        </div>
        <div>
          <h2>
            {space?.footprintFits ? (
              <CheckCircle2 size={20} aria-hidden />
            ) : (
              <AlertTriangle size={20} aria-hidden />
            )}
            Footprint ·{" "}
            {space
              ? space.footprintFits
                ? "Fits"
                : "Does not fit"
              : "Measurements needed"}
          </h2>
          <p>
            Room: {m?.roomWidth ?? "—"} × {m?.roomDepth ?? "—"} cm
          </p>
          <button className="secondary" onClick={() => onEdit("room")}>
            Review room
            <ArrowRight size={16} aria-hidden />
          </button>
        </div>
      </article>
      <article
        className={`summary-result-card ${space && (!space.advanced || space.allowanceFits) ? "summary-positive" : "summary-attention"}`}
      >
        <div className="summary-visual">
          <EquipmentThumbnail
            id={id}
            image={item.referenceImage}
            name={item.name}
            className="h-full w-full"
          />
        </div>
        <div>
          <h2>
            <Ruler size={20} aria-hidden />
            Extra space around equipment ·{" "}
            {!space
              ? "Measurements needed"
              : !space.advanced
                ? "Not requested"
                : !space.reviewed
                  ? "Review required"
                  : space.allowanceFits
                    ? "Fits"
                    : "Does not fit"}
          </h2>
          {space?.advanced && (
            <>
              <p>
                Required: {space.requiredWidth} × {space.requiredDepth} cm
              </p>
              {space.unusedWidth < 0 && (
                <p>{displayCm(-space.unusedWidth)} cm width shortfall</p>
              )}
              {space.unusedDepth < 0 && (
                <p>{displayCm(-space.unusedDepth)} cm depth shortfall</p>
              )}
            </>
          )}
          <button className="secondary" onClick={() => onEdit("access")}>
            Review extra space around equipment
            <ArrowRight size={16} aria-hidden />
          </button>
        </div>
      </article>
      <article
        className={`summary-result-card ${!na && door.remaining !== null && door.remaining < 0 ? "summary-attention" : "summary-neutral"}`}
      >
        <div className="summary-visual">
          <DoorMeasurementGuide width={plan.doorways[id]?.doorwayWidth} />
        </div>
        <div>
          <h2>
            <DoorOpen size={20} aria-hidden />
            Doorway ·{" "}
            {na
              ? "Not applicable"
              : door.remaining === null
                ? "Not checked"
                : door.remaining < 0
                  ? `${displayCm(-door.remaining)} cm short`
                  : door.remaining === 0
                    ? "No spare width"
                    : "Width fits"}
          </h2>
          {!na && door.remaining !== null && (
            <p>
              Opening: {plan.doorways[id]?.doorwayWidth} cm
              <br />
              Transport: {plan.doorways[id]?.transportWidth} cm
              <br />
              Required: {displayCm(door.required!)} cm
            </p>
          )}
          <Link className="secondary" href={contextPath("/doorway", id)}>
            Review doorway
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </article>
      {missing.length > 0 && (
        <details className="workflow-details">
          <summary>Missing information & confirmations</summary>
          <ul>
            {missing.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
