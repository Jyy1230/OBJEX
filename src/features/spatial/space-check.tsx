"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Camera, CheckCircle2, XCircle, Info } from "lucide-react";
import { Button, primaryActionClass } from "@/components/ui/button";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Disclosure } from "../planning/visual-ui";
import { ProductInfo } from "../planning/product-info";
import { assetForEquipment, contextPath } from "../planning/assets";
import { RoomAnalysis } from "../ai/room";
import { PlanningAI } from "../ai/planning";
import { usePlan } from "./use-plan";
import { readPlan, resolveEquipment } from "./store";
import { writeSession } from "./session";
import { Field, number, useEquipmentId, EquipmentSelect } from "./ui";
import type { SpatialMeasurements } from "./types";
import {
  checkedFootprint,
  recordFootprint,
  measurementError,
  spaceSentence,
  basis,
} from "./footprint";
import { SpaceProgress } from "./space-progress";
import { SpatialDiagram } from "./diagrams";
import { EquipmentSizeGuide, RoomSizeGuide } from "./planning-visuals";
import {
  parseSpaceStep,
  spacePath,
  restoreSpaceDraft,
  parsePlanningView,
  type SpaceStep,
} from "./workflow";
export function SpaceCheck({
  initialEquipmentId,
}: { initialEquipmentId?: string } = {}) {
  const { plan, ready, update, warning } = usePlan(),
    [id, choose] = useEquipmentId(plan, initialEquipmentId),
    q = useSearchParams(),
    router = useRouter();
  const resume = q.get("resume") === "true",
    loadKey = `${id}:${resume}`;
  const [m, setM] = useState<SpatialMeasurements>({}),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [choosing, setChoosing] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setM(restoreSpaceDraft(id, readPlan().measurements[id] ?? {}, resume));
      setLoaded(loadKey);
      setError("");
    }, 0);
    return () => clearTimeout(t);
  }, [id, resume, loadKey]);
  const requested = parseSpaceStep(q.get("step"));
  const step: SpaceStep =
    requested === "equipment"
      ? "equipment"
      : measurementError(m)
        ? "equipment"
        : requested === "room"
          ? "room"
          : measurementError(m, true)
            ? "room"
            : "results";
  const item = resolveEquipment(plan, id),
    view = parsePlanningView(q.get("view"));
  function edit(next: SpatialMeasurements) {
    setM(next);
    writeSession(`ruang:fit-draft:v1:${id}`, next);
    setError("");
  }
  function go(next: SpaceStep) {
    const url = spacePath(id, next) + (resume ? "&resume=true" : "");
    router.push(url);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function submit(e: React.SubmitEvent) {
    e.preventDefault();
    const problem = measurementError(m, step === "room");
    if (problem) {
      setError(problem);
      return;
    }
    if (step === "equipment") {
      go("room");
      return;
    }
    edit(recordFootprint(m));
    go("results");
  }
  const result = checkedFootprint(m),
    saved = plan.measurements[id],
    asset = assetForEquipment(id);
  if (!ready || loaded !== loadKey)
    return <p role="status">Loading measurements…</p>;
  if (!item)
    return (
      <>
        <h1 className="text-h1 font-semibold">
          Choose equipment to check your space
        </h1>
        <Link className="secondary" href="/equipment">
          Choose equipment
        </Link>
      </>
    );
  const selected = (
    <div className="workflow-equipment">
      <EquipmentThumbnail
        id={id}
        image={item.referenceImage}
        name={item.name}
        className="h-14 w-14"
      />
      <div>
        <strong>{item.name}</strong>
        <p>
          {m.width ?? "—"} × {m.depth ?? "—"} cm
        </p>
      </div>
      <button
        type="button"
        className="text-action"
        onClick={() => setChoosing(!choosing)}
      >
        Change
      </button>
    </div>
  );
  return (
    <div className="planning-workflow simple-space-check">
      <div className="workflow-back">
        <button
          className="icon-button"
          aria-label="Back"
          onClick={() =>
            step === "equipment"
              ? router.push(contextPath("/equipment", id))
              : go(step === "results" ? "room" : "equipment")
          }
        >
          <ArrowLeft size={22} />
        </button>
        <span>Check your space</span>
      </div>
      <SpaceProgress step={step} m={m} onChange={go} />
      {step === "results" ? (
        <>
          <h1 className="text-h1 font-semibold">Your space check</h1>
          <section
            className={`fit-verdict ${!result ? "fit-missing" : result.footprintFits ? "fit-yes" : "fit-no"}`}
            aria-live="polite"
          >
            {result ? (
              result.footprintFits ? (
                <CheckCircle2 size={32} />
              ) : (
                <XCircle size={32} />
              )
            ) : (
              <Info size={32} />
            )}
            <div>
              <h2>
                {!result
                  ? "Measurements needed"
                  : result.footprintFits
                    ? "It fits!"
                    : "Does not fit"}
              </h2>
              <p>
                {result
                  ? `${item.name} ${result.footprintFits ? "fits" : "does not fit"} in your ${m.roomWidth} × ${m.roomDepth} cm space.`
                  : "Complete the measurements and run a new footprint check."}
              </p>
            </div>
          </section>
          {result ? (
            <>
              <p className="remaining-space">{spaceSentence(result)}</p>
              <SpatialDiagram id={id} m={m} r={result} />
              <p className="text-small text-muted">
                {result.orientation === "rotated"
                  ? "Shown turned sideways."
                  : "Shown in its original position."}{" "}
                Both positions were checked automatically.
              </p>
            </>
          ) : (
            <button className={primaryActionClass} onClick={() => go("room")}>
              Complete measurements
            </button>
          )}
          <div className="result-actions">
            <Button
              className={result && !result.footprintFits ? "secondary" : ""}
              onClick={() => {
                if (
                  result &&
                  update({
                    ...plan,
                    selected: plan.selected.includes(id)
                      ? plan.selected
                      : [...plan.selected, id],
                    measurements: { ...plan.measurements, [id]: m },
                  })
                )
                  setError("Saved to My Plan");
              }}
              disabled={!result}
            >
              {saved?.footprintCheck === m.footprintCheck && result
                ? "Save updated plan"
                : "Save to My Plan"}
            </Button>
            <Link
              className={
                result && !result.footprintFits
                  ? primaryActionClass
                  : "secondary"
              }
              href={contextPath("/compare", id)}
            >
              {result && !result.footprintFits
                ? "Compare other equipment"
                : "Compare equipment"}
            </Link>
            <button className="text-action" onClick={() => go("equipment")}>
              Edit measurements
            </button>
          </div>
          <section className="result-ar-card">
            <h2>See it in your room</h2>
            <EquipmentThumbnail
              id={id}
              image={item.referenceImage}
              name={item.name}
              className="result-equipment-image"
              sizes="(max-width: 640px) 90vw, 480px"
            />
            {asset?.model ? (
              <Link
                className={primaryActionClass}
                href={contextPath("/preview", id)}
              >
                <Camera size={20} />
                See it in your room
              </Link>
            ) : (
              <>
                <p>No matching 3D model available.</p>
                <Link className="secondary" href={contextPath("/create", id)}>
                  Import a 3D model
                </Link>
              </>
            )}
          </section>
          <Disclosure
            title="Optional AI planning insights & layouts"
            open={view !== "result"}
          >
            <PlanningAI
              plan={{
                ...plan,
                measurements: { ...plan.measurements, [id]: m },
              }}
              id={id}
              m={m}
            />
          </Disclosure>
          <Link className="text-action" href="/my-plan">
            Review My Plan
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-h1 font-semibold">
            {step === "equipment"
              ? "Equipment size"
              : "Measure the space at home"}
          </h1>
          {selected}
          {choosing && (
            <EquipmentSelect
              plan={plan}
              id={id}
              onChange={(next) => {
                choose(next);
                router.push(spacePath(next));
                setChoosing(false);
              }}
            />
          )}
          <form
            className="workflow-step"
            onSubmit={submit}
            id="space-measurements"
          >
            {step === "equipment" ? (
              <>
                <EquipmentSizeGuide
                  id={id}
                  image={item.referenceImage}
                  name={item.name}
                />
                <div className="workflow-fields">
                  <Field
                    label="Equipment width (cm)"
                    displayLabel="Width — Side to side"
                    unit="cm"
                    value={m.width}
                    required
                    onChange={(v) =>
                      edit({
                        ...m,
                        width: number(v),
                        confirmed: false,
                        measurementOrigin: "user",
                      })
                    }
                  />
                  <Field
                    label="Equipment length (cm)"
                    displayLabel="Length — Front to back"
                    unit="cm"
                    value={m.depth}
                    required
                    onChange={(v) =>
                      edit({
                        ...m,
                        depth: number(v),
                        confirmed: false,
                        measurementOrigin: "user",
                      })
                    }
                  />
                </div>
                <Disclosure title="Measurement sources & product information">
                  <p>{basis(m)}</p>
                  <Field
                    label="Measurement source"
                    type="text"
                    value={m.source}
                    onChange={(v) => edit({ ...m, source: v })}
                  />
                  <ProductInfo id={id} compact />
                  <p>
                    Height: {m.height ?? "Not available"}
                    {m.height ? " cm" : ""}. Height is not used for this
                    floor-space check.
                  </p>
                </Disclosure>
                <Button type="submit">Continue</Button>
              </>
            ) : (
              <>
                <RoomSizeGuide />
                <p>
                  Measure the empty floor space where your equipment will go,
                  excluding furniture that will remain.
                </p>
                <div className="workflow-fields">
                  <Field
                    label="Room width (cm)"
                    displayLabel="Width (side to side)"
                    unit="cm"
                    value={m.roomWidth}
                    required
                    onChange={(v) => edit({ ...m, roomWidth: number(v) })}
                  />
                  <Field
                    label="Room length (cm)"
                    displayLabel="Length (front to back)"
                    unit="cm"
                    value={m.roomDepth}
                    required
                    onChange={(v) => edit({ ...m, roomDepth: number(v) })}
                  />
                </div>
                <Button type="submit">Check if it fits</Button>
              </>
            )}
          </form>
          {step === "room" && (
            <section className="room-ai-secondary">
              <Camera size={22} aria-hidden />
              <Disclosure title="Understand your room with AI">
                <p className="text-small">
                  Optional photo analysis. You still enter your own room
                  measurements.
                </p>
                <RoomAnalysis id={id} />
              </Disclosure>
            </section>
          )}
        </>
      )}
      {(error || warning) && (
        <p role="status" className="safety-note">
          {error || warning}
        </p>
      )}
      <p className="workflow-limitation">
        Based on your dimensions. Confirm suitability with your supplier or care
        team.
      </p>
      {step === "results" && (
        <p className="text-caption text-muted">
          Remaining dimensions are not walking space or clinical clearance.
          Confirm delivery and assembly requirements with your supplier.
        </p>
      )}
    </div>
  );
}
