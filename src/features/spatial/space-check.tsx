"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  RotateCw,
  CheckCircle2,
  XCircle,
  Info,
  Bookmark,
} from "lucide-react";
import { Button, primaryActionClass } from "@/components/ui/button";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { contextPath } from "../planning/assets";
import { SupplierAction } from "../planning/supplier-action";
import { supplierUrlForEquipment } from "../planning/supplier-url";
import { EquipmentChooser } from "../planning/equipment-chooser";
import { findEquipment } from "../planning/catalogue";
import { RoomAnalysis } from "../ai/room";
import { ResultInsights } from "../ai/result-insights";
import { usePlan } from "./use-plan";
import { useNavigationSection } from "@/components/layout/navigation-context";
import { removeSavedEquipment } from "./report-scope";
import { readPlan, resolveEquipment } from "./store";
import { writeSession } from "./session";
import {
  Field,
  FormError,
  number,
  useEquipmentId,
  EquipmentSelect,
} from "./ui";
import type { SpatialMeasurements } from "./types";
import {
  orientationPreview,
  checkedFootprint,
  recordFootprint,
  measurementError,
  spaceSentence,
  validDimension,
} from "./footprint";
import { SpaceProgress } from "./space-progress";
import { SpatialDiagram } from "./diagrams";
import { EquipmentSizeGuide, RoomSizeGuide } from "./planning-visuals";
import {
  parseSpaceStep,
  spacePath,
  restoreSpaceDraft,
  type SpaceStep,
} from "./workflow";
export function SpaceCheck({
  initialEquipmentId,
}: { initialEquipmentId?: string } = {}) {
  const { plan, ready, update, warning } = usePlan(),
    [id, choose] = useEquipmentId(plan, initialEquipmentId),
    q = useSearchParams(),
    router = useRouter();
  const section = useNavigationSection();
  const measurementsForm = useRef<HTMLFormElement>(null);
  const resume = q.get("resume") === "true",
    loadKey = `${id}:${resume}`;
  const [preview, setPreview] = useState<"original" | "rotated" | null>(null);
  const [m, setM] = useState<SpatialMeasurements>({}),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [formError, setFormError] = useState(""),
    [choosing, setChoosing] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setM(restoreSpaceDraft(id, readPlan().measurements[id] ?? {}, resume));
      setLoaded(loadKey);
      setPreview(null);
      setError("");
      setFormError("");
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
  const item = resolveEquipment(plan, id);

  function edit(next: SpatialMeasurements) {
    setM(next);
    setPreview(null);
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
      // Keep the message beside the fields and move focus to the first field to fix.
      setFormError(problem);
      const form = e.currentTarget as HTMLFormElement;
      requestAnimationFrame(() =>
        form
          .querySelector<HTMLInputElement>('input[aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }
    setFormError("");
    if (step === "equipment") {
      go("room");
      return;
    }
    edit(recordFootprint(m));
    go("results");
  }
  const automatic = checkedFootprint(m),
    result = automatic
      ? preview
        ? orientationPreview({ ...m, orientation: preview })
        : automatic
      : null,
    saved = plan.measurements[id],
    isSaved = Boolean(
      result &&
      plan.selected.includes(id) &&
      saved?.footprintCheck === m.footprintCheck,
    );
  // After a failed submit, the message tracks the current values and clears once they are valid.
  const fieldError = formError
    ? measurementError(m, step === "room")
    : undefined;
  const invalid = (v: unknown) => Boolean(fieldError) && !validDimension(v);
  if (!ready || loaded !== loadKey)
    return <p role="status">Loading measurements…</p>;
  if (!item)
    return (
      <section className="choose-equipment-empty">
        <h1 className="text-h1 font-semibold">
          Choose equipment to check your space
        </h1>
        <EquipmentChooser purpose="check" />
        <Link className="secondary" href="/equipment/custom?new=true">
          Use your own equipment
        </Link>
      </section>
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
              ? router.push(
                  resume || section === "/my-plan"
                    ? "/my-plan"
                    : section === "/"
                      ? "/"
                      : id.startsWith("user-")
                        ? contextPath("/equipment", id)
                        : `/equipment/${id}`,
                )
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
              {preview && (
                <p role="status" className="orientation-preview-context">
                  {preview === "rotated" ? "Sideways" : "Original"} preview ·
                  Automatic check:{" "}
                  {automatic?.footprintFits ? "Fits" : "Does not fit"}
                </p>
              )}
              <SpatialDiagram id={id} m={m} r={result} />
              <div
                className={`result-diagram-actions ${supplierUrlForEquipment(id) ? "has-supplier" : ""}`}
              >
                <button
                  className="secondary rotate-footprint"
                  onClick={() =>
                    setPreview(
                      result.orientation === "original"
                        ? "rotated"
                        : "original",
                    )
                  }
                >
                  <RotateCw size={20} aria-hidden />
                  <span>Rotate 90°</span>
                </button>
                <SupplierAction id={id} name={item.name} />
              </div>
            </>
          ) : (
            <button className={primaryActionClass} onClick={() => go("room")}>
              Complete measurements
            </button>
          )}
          <div className="result-actions">
            <Button
              variant={isSaved ? "primary" : "secondary"}
              className="save-plan-action"
              aria-pressed={isSaved}
              onClick={() => {
                if (isSaved) {
                  if (update(removeSavedEquipment(plan, id)))
                    setError("Removed from My Plan");
                  return;
                }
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
              <Bookmark
                size={20}
                fill={plan.selected.includes(id) ? "currentColor" : "none"}
                aria-hidden
              />
              {isSaved ? "Saved to My Plan" : "Save to My Plan"}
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
          <ResultInsights
            plan={plan}
            id={id}
            m={m}
            result={result}
            onPreview={setPreview}
            onEdit={() => go("equipment")}
          />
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
            ref={measurementsForm}
            className="workflow-step"
            onSubmit={submit}
            id="space-measurements"
            noValidate
          >
            {step === "equipment" ? (
              <>
                <EquipmentSizeGuide
                  id={id}
                  image={item.referenceImage}
                  name={item.name}
                />
                {findEquipment(id)?.research?.requiresMeasuredFootprint && (
                  <p className="safety-note">
                    Listed dimensions may describe the pot rather than the full
                    object. Enter its actual overall width and length.
                  </p>
                )}
                <div className="workflow-fields">
                  <Field
                    label="Equipment width (cm)"
                    displayLabel="Width"
                    description="Side to side"
                    unit="cm"
                    value={m.width}
                    required
                    invalid={invalid(m.width)}
                    errorId="space-form-error"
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
                    displayLabel="Length"
                    description="Front to back"
                    unit="cm"
                    value={m.depth}
                    required
                    invalid={invalid(m.depth)}
                    errorId="space-form-error"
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
                <FormError message={fieldError} />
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
                    invalid={invalid(m.roomWidth)}
                    errorId="space-form-error"
                    onChange={(v) => edit({ ...m, roomWidth: number(v) })}
                  />
                  <Field
                    label="Room length (cm)"
                    displayLabel="Length (front to back)"
                    unit="cm"
                    value={m.roomDepth}
                    required
                    invalid={invalid(m.roomDepth)}
                    errorId="space-form-error"
                    onChange={(v) => edit({ ...m, roomDepth: number(v) })}
                  />
                </div>
                <FormError message={fieldError} />
                <Button type="submit">Check if it fits</Button>
              </>
            )}
          </form>
          {step === "room" && (
            <RoomAnalysis
              id={id}
              onContinue={() =>
                measurementsForm.current
                  ?.querySelector<HTMLInputElement>("input")
                  ?.focus()
              }
            />
          )}
        </>
      )}
      {(error || warning) && (
        <p role="status" className="safety-note">
          {error || warning}
        </p>
      )}
      {step === "results" && (
        <p className="text-caption text-muted">
          Remaining dimensions are not walking space or clinical clearance.
          Confirm delivery and assembly requirements with your supplier.
        </p>
      )}
    </div>
  );
}
