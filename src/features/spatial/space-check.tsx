"use client";
import { writeSession, savedPlanPath } from "./session";
import { stable } from "../ai/contracts";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, RotateCw } from "lucide-react";
import { Button, primaryActionClass } from "@/components/ui/button";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Disclosure } from "../planning/visual-ui";
import { contextPath } from "../planning/assets";
import { RoomAnalysis } from "../ai/room";
import { PlanningAI } from "../ai/planning";
import { usePlan } from "./use-plan";
import { readPlan, resolveEquipment } from "./store";
import { assessPlanning, safePlanning } from "./engine";
import {
  blankAllowances,
  purposes,
  sides,
  type SpatialMeasurements,
} from "./types";
import { EquipmentSelect, Field, number, useEquipmentId, Status } from "./ui";
import { SpatialDiagram } from "./diagrams";
import {
  EquipmentSizeGuide,
  RoomSizeGuide,
  AccessDirectionGuide,
  MeasurementBars,
} from "./planning-visuals";
import { SpaceProgress } from "./space-progress";
import { PlanningSummary } from "./planning-summary";
import {
  spaceSteps,
  spaceCheckpointKey,
  parseSpaceStep,
  parsePlanningView,
  spacePath,
  stepError,
  restoreSpaceDraft,
  resumeSpaceStep,
  displayCm,
  type SpaceStep,
  type PlanningView,
} from "./workflow";
export function SpaceCheck({
  initialEquipmentId,
}: { initialEquipmentId?: string } = {}) {
  const { plan, ready, warning, update } = usePlan(),
    [id, choose] = useEquipmentId(plan, initialEquipmentId),
    q = useSearchParams(),
    router = useRouter();
  const requestedStep = parseSpaceStep(q.get("step")),
    view = parsePlanningView(q.get("view"));
  const [m, setM] = useState<SpatialMeasurements>({
      mode: "basic",
      orientation: "auto",
    }),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [choosing, setChoosing] = useState(false),
    [notice, setNotice] = useState("");
  const resume = q.get("resume") === "true";
  const loadKey = `${id}:${resume}`;
  const step =
    loaded === loadKey ? resumeSpaceStep(m, requestedStep) : "equipment";
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const draft = restoreSpaceDraft(
        id,
        readPlan().measurements[id] ?? {},
        resume,
      );
      setM(draft);
      writeSession(`ruang:fit-draft:v1:${id}`, draft);
      setLoaded(loadKey);
      setError("");
      setNotice("");
    }, 0);
    return () => clearTimeout(t);
  }, [id, resume, loadKey]);
  useEffect(() => {
    const t = setTimeout(
      () => heading.current?.focus({ preventScroll: true }),
      0,
    );
    return () => clearTimeout(t);
  }, [step, view]);
  useEffect(() => {
    if (loaded !== loadKey || !q.get("step")) return;
    try {
      writeSession(spaceCheckpointKey(id), step);
    } catch {}
  }, [id, loaded, step, q, loadKey]);
  useEffect(() => {
    if (loaded === loadKey && requestedStep !== step) {
      const params = new URLSearchParams(window.location.search);
      params.set("step", step);
      params.delete("view");
      window.history.replaceState(null, "", `/space-fit?${params}`);
    }
  }, [loaded, id, requestedStep, step, loadKey]);
  const equipment = resolveEquipment(plan, id),
    r = loaded === loadKey ? safePlanning(m) : null;
  function go(
    next: SpaceStep,
    nextView: PlanningView = "result",
    equipmentId = id,
  ) {
    try {
      writeSession(spaceCheckpointKey(equipmentId), next);
    } catch {}
    const path = spacePath(equipmentId, next, nextView);
    window.history.pushState(null, "", resume ? savedPlanPath(path) : path);
    setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function edit(next: SpatialMeasurements) {
    try {
      writeSession(spaceCheckpointKey(id), step);
    } catch {}
    setM(next);
    setError("");
    setNotice("");
    try {
      writeSession(`ruang:fit-draft:v1:${id}`, next);
    } catch {
      setError(
        "Draft could not be saved. Keep this page open until you save or export your plan.",
      );
    }
  }
  function navigate(next: SpaceStep) {
    const target = spaceSteps.indexOf(next);
    if (target > spaceSteps.indexOf(step)) {
      for (const prior of spaceSteps.slice(0, target)) {
        const message = stepError(prior, m);
        if (message) {
          go(prior);
          setError(message);
          return;
        }
      }
    }
    go(next);
  }
  function submit(e: React.SubmitEvent) {
    e.preventDefault();
    const issue = stepError(step, m);
    if (issue) {
      setError(issue);
      return;
    }
    if (step === "equipment") {
      go("room");
      return;
    }
    if (step === "room") {
      go("access");
      return;
    }
    try {
      assessPlanning(m);
      if (
        update({
          ...plan,
          selected: plan.selected.includes(id)
            ? plan.selected
            : [...plan.selected, id],
          measurements: { ...plan.measurements, [id]: m },
        })
      ) {
        go("results");
        setNotice("Space check saved");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check your measurements.");
    }
  }
  if (!ready || loaded !== loadKey)
    return <p role="status">Loading measurements…</p>;
  if (!equipment)
    return (
      <>
        <h1 className="text-h1 font-semibold">
          {id ? "Equipment not found" : "Choose equipment to check your space"}
        </h1>
        <Link className="secondary mt-4" href="/equipment">
          Choose equipment on this device
        </Link>
      </>
    );
  const selected = (
    <div className="workflow-equipment">
      <EquipmentThumbnail
        id={id}
        image={equipment.referenceImage}
        name={equipment.name}
        className="h-16 w-16"
      />
      <div>
        <p className="font-semibold">{equipment.name}</p>
        <p className="text-caption text-muted">Selected equipment</p>
      </div>
      {step === "equipment" && (
        <button
          className="text-action"
          type="button"
          onClick={() => setChoosing(!choosing)}
        >
          Change equipment
        </button>
      )}
    </div>
  );
  const titles: Record<SpaceStep, string> = {
    equipment: "Equipment size",
    room: "Room size",
    access: "Access space",
    results:
      view === "summary"
        ? "Your planning results"
        : view === "insights"
          ? "AI planning insights"
          : view === "layouts"
            ? "Compare layouts"
            : "Space check",
  };
  return (
    <div className="planning-workflow">
      <div className="workflow-topline">
        <button
          type="button"
          className="workflow-back"
          aria-label="Back"
          onClick={() =>
            step === "equipment"
              ? router.push("/equipment")
              : step === "results" && view !== "result"
                ? go("results", view === "summary" ? "result" : "summary")
                : go(spaceSteps[Math.max(0, spaceSteps.indexOf(step) - 1)])
          }
        >
          <ArrowLeft size={21} />
        </button>
        <span>Check your space</span>
      </div>
      {(step !== "results" || view === "result") && (
        <SpaceProgress step={step} m={m} onChange={navigate} />
      )}
      <h1
        ref={heading}
        tabIndex={-1}
        className="workflow-heading text-h1 font-semibold"
      >
        {titles[step]}
      </h1>
      <p className="workflow-limitation">
        Planning support, not a safety or delivery assessment.
      </p>
      {step !== "results" && plan.measurements[id] && (
        <p className="workflow-data-status" role="status">
          {stable({ mode: "basic", orientation: "auto", ...m }) ===
          stable({
            mode: "basic",
            orientation: "auto",
            ...plan.measurements[id],
          })
            ? "Saved measurements prefilled. Review each step before continuing."
            : "Measurements changed. Results need recalculation and an explicit save; My Plan still uses the saved measurements."}
        </p>
      )}
      {step !== "results" ? (
        <form
          id="space-measurements"
          className="workflow-step"
          onSubmit={submit}
        >
          {step === "equipment" && (
            <>
              {selected}
              {m.confirmed !== true &&
                m.source?.includes("supplier research") && (
                  <p className="text-caption text-muted">
                    Supplier research values are prefilled, not user-confirmed.
                    Review the source and any provisional dimensions before
                    continuing; model geometry is separate.
                  </p>
                )}
              {choosing && (
                <EquipmentSelect
                  plan={plan}
                  id={id}
                  onChange={(next) => {
                    choose(next);
                    setChoosing(false);
                    go("equipment", "result", next);
                  }}
                />
              )}
              <EquipmentSizeGuide
                id={id}
                image={equipment.referenceImage}
                name={equipment.name}
              />
              <div className="workflow-fields">
                <Field
                  label="Equipment width (cm)"
                  displayLabel="Width"
                  unit="cm"
                  value={m.width}
                  onChange={(v) =>
                    edit({ ...m, width: number(v), confirmed: false })
                  }
                  required
                />
                <Field
                  label="Equipment depth (cm)"
                  displayLabel="Depth"
                  unit="cm"
                  value={m.depth}
                  onChange={(v) =>
                    edit({ ...m, depth: number(v), confirmed: false })
                  }
                  required
                />
                <Field
                  label="Optional equipment height (cm)"
                  displayLabel="Height (optional)"
                  unit="cm"
                  value={m.height}
                  onChange={(v) => edit({ ...m, height: number(v) })}
                />
                <Field
                  label="Measurement source"
                  displayLabel="Measurement source (optional)"
                  type="text"
                  value={m.source}
                  onChange={(v) => edit({ ...m, source: v })}
                />
                <label className="workflow-confirm">
                  <input
                    type="checkbox"
                    checked={m.confirmed === true}
                    onChange={(e) =>
                      edit({ ...m, confirmed: e.target.checked })
                    }
                  />
                  I confirmed the physical equipment width and depth with a
                  supplier or by measuring the equipment.
                </label>
                <p className="text-caption text-muted">
                  AR preview size is not a measurement. User confirmation is not
                  independent verification.
                </p>
              </div>
            </>
          )}
          {step === "room" && (
            <>
              <p className="workflow-description">
                Measure the clear floor area.
              </p>
              <RoomSizeGuide />
              <div className="workflow-fields">
                <Field
                  label="Available floor width (cm)"
                  displayLabel="Width"
                  unit="cm"
                  value={m.roomWidth}
                  onChange={(v) => edit({ ...m, roomWidth: number(v) })}
                  required
                />
                <Field
                  label="Available floor depth (cm)"
                  displayLabel="Depth"
                  unit="cm"
                  value={m.roomDepth}
                  onChange={(v) => edit({ ...m, roomDepth: number(v) })}
                  required
                />
              </div>
            </>
          )}
          {step === "access" && (
            <>
              <fieldset className="workflow-segment">
                <legend className="sr-only">Planning mode</legend>
                {[
                  ["basic", "Basic"],
                  ["advanced", "Advanced"],
                ].map(([value, label]) => (
                  <label
                    key={value}
                    data-selected={(m.mode ?? "basic") === value}
                  >
                    <input
                      className="sr-only"
                      aria-label={
                        value === "basic"
                          ? "Basic Footprint Check"
                          : "Advanced Space Planning"
                      }
                      type="radio"
                      name="planning-mode"
                      checked={(m.mode ?? "basic") === value}
                      onChange={() =>
                        edit({
                          ...m,
                          mode: value as SpatialMeasurements["mode"],
                          allowances: m.allowances ?? blankAllowances(),
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
              {m.mode === "advanced" ? (
                <>
                  <AccessDirectionGuide category={equipment.category} />
                  <div className="allowance-table">
                    <div className="allowance-table-head">
                      <span>Side</span>
                      <span>Allowance (cm)</span>
                      <span>Purpose</span>
                    </div>
                    {sides.map((side) => (
                      <div className="allowance-row" key={side}>
                        <span className="font-semibold capitalize">{side}</span>
                        <Field
                          label={`${side[0].toUpperCase() + side.slice(1)} allowance (cm)`}
                          displayLabel=""
                          unit="cm"
                          value={m.allowances?.[side]?.value}
                          required
                          onChange={(v) =>
                            edit({
                              ...m,
                              allowancesConfirmed: false,
                              allowances: {
                                ...(m.allowances ?? blankAllowances()),
                                [side]: {
                                  ...(m.allowances?.[side] ?? {
                                    purpose: "Custom allowance",
                                  }),
                                  value: number(v),
                                },
                              },
                            })
                          }
                        />
                        <label>
                          <span className="sr-only">{side} purpose</span>
                          <select
                            aria-label={`${side} purpose`}
                            className="field"
                            value={
                              m.allowances?.[side]?.purpose ??
                              "Custom allowance"
                            }
                            onChange={(e) =>
                              edit({
                                ...m,
                                allowancesConfirmed: false,
                                allowances: {
                                  ...(m.allowances ?? blankAllowances()),
                                  [side]: {
                                    ...m.allowances?.[side],
                                    purpose: e.target.value,
                                  },
                                },
                              })
                            }
                          >
                            {purposes.map((p) => (
                              <option key={p}>{p}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    ))}
                  </div>
                  <label className="workflow-confirm">
                    <input
                      type="checkbox"
                      checked={m.allowancesConfirmed === true}
                      onChange={(e) =>
                        edit({ ...m, allowancesConfirmed: e.target.checked })
                      }
                    />
                    I entered and reviewed all four selected allowances.
                  </label>
                  <p className="text-caption text-muted">
                    Your own allowances, not recommended minimums. Enter 0 where
                    none is intended. Sides are relative to equipment at 0°.
                  </p>
                </>
              ) : (
                <p className="workflow-description">
                  Check the equipment footprint only. Switch to Advanced to add
                  your own access allowances.
                </p>
              )}
              <label className="workflow-orientation">
                Orientation
                <select
                  aria-label="Orientation"
                  className="field"
                  value={m.orientation ?? "auto"}
                  onChange={(e) =>
                    edit({
                      ...m,
                      orientation: e.target
                        .value as SpatialMeasurements["orientation"],
                    })
                  }
                >
                  <option value="auto">Compare both orientations</option>
                  <option value="original">Original (0°)</option>
                  <option value="rotated">Clockwise 90°</option>
                </select>
              </label>
              <Disclosure title="Orientation & source details">
                <p>
                  Clockwise rotation maps front → left, rear → right, right →
                  front and left → rear. Allowances move with the equipment; no
                  model stretching.
                </p>
                <Field
                  label="Source checked on"
                  type="date"
                  value={m.sourceDate}
                  onChange={(v) => edit({ ...m, sourceDate: v })}
                />
              </Disclosure>
            </>
          )}
          {error && (
            <p role="alert" className="safety-note text-error">
              {error}
            </p>
          )}
          {warning && (
            <p role="alert" className="safety-note text-error">
              {warning}
            </p>
          )}
          {step !== "room" && (
            <Button type="submit" className="workflow-primary">
              {step === "equipment"
                ? "Continue to room size"
                : "Check fit & save"}
              <ArrowRight size={18} aria-hidden />
            </Button>
          )}
        </form>
      ) : (
        <>
          {view === "result" && (
            <section className="workflow-step" aria-label="Space check results">
              {selected}
              {r ? (
                <>
                  <div className="workflow-status-group">
                    <Status
                      text={
                        r.footprintFits
                          ? "Footprint fits"
                          : "Footprint does not fit"
                      }
                      tone={r.footprintFits ? "success" : "error"}
                    />
                    <Status
                      text={
                        !r.advanced
                          ? "Access space not requested"
                          : !r.reviewed
                            ? "Review access allowances"
                            : r.allowanceFits
                              ? "Selected access space fits"
                              : "Access space does not fit"
                      }
                      tone={
                        !r.advanced || r.allowanceFits ? "success" : "review"
                      }
                    />
                  </div>
                  <SpatialDiagram compact m={m} r={r} id={equipment.category} />
                  <div className="result-required">
                    <div>
                      <p className="text-caption text-muted">
                        Required · {r.orientation === "rotated" ? "90°" : "0°"}
                      </p>
                      <strong>
                        {r.requiredWidth} × {r.requiredDepth} cm
                      </strong>
                    </div>
                    <span
                      className={
                        r.unusedWidth < 0 || r.unusedDepth < 0
                          ? "shortfall-label"
                          : "surplus-label"
                      }
                    >
                      {r.unusedWidth < 0
                        ? `${displayCm(-r.unusedWidth)} cm width shortfall`
                        : r.unusedDepth < 0
                          ? `${displayCm(-r.unusedDepth)} cm depth shortfall`
                          : "Within selected extents"}
                    </span>
                  </div>
                  <dl className="result-extents">
                    <div>
                      <dt>
                        Width {r.unusedWidth < 0 ? "shortfall" : "surplus"}
                      </dt>
                      <dd>{displayCm(Math.abs(r.unusedWidth))} cm</dd>
                    </div>
                    <div>
                      <dt>
                        Depth {r.unusedDepth < 0 ? "shortfall" : "surplus"}
                      </dt>
                      <dd>{displayCm(Math.abs(r.unusedDepth))} cm</dd>
                    </div>
                  </dl>
                  {r.advanced && (
                    <MeasurementBars
                      available={m.roomWidth!}
                      required={r.requiredWidth}
                    />
                  )}
                  <p className="text-caption text-muted">
                    Total unused extents, not manoeuvring clearance.{" "}
                    {r.advanced && !r.reviewed
                      ? "Required sizes are provisional until allowances are reviewed."
                      : ""}
                  </p>
                </>
              ) : (
                <p className="safety-note">
                  Measurements needed. Confirm equipment dimensions and room
                  size before checking fit.
                </p>
              )}
              <div className="workflow-secondary-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => go("equipment")}
                >
                  Edit measurements
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={!r}
                  onClick={() =>
                    edit({
                      ...m,
                      orientation:
                        r?.orientation === "rotated" ? "original" : "rotated",
                    })
                  }
                >
                  <RotateCw size={18} aria-hidden />
                  Rotate 90°
                </button>
              </div>
              <button
                type="button"
                className="secondary w-full"
                onClick={() => go("results", "layouts")}
              >
                Explore layouts
              </button>
              {notice && (
                <p role="status" className="saved-feedback text-success">
                  {notice}
                </p>
              )}
              {r &&
                stable({ mode: "basic", orientation: "auto", ...m }) !==
                  stable({
                    mode: "basic",
                    orientation: "auto",
                    ...plan.measurements[id],
                  }) && (
                  <>
                    <p className="safety-note">
                      Preview changed. Save explicitly to update My Plan.
                    </p>
                    <Button
                      className="workflow-primary"
                      onClick={() => {
                        const issue = stepError("access", m);
                        if (issue) {
                          go("access");
                          setError(issue);
                          return;
                        }
                        if (
                          update({
                            ...plan,
                            selected: plan.selected.includes(id)
                              ? plan.selected
                              : [...plan.selected, id],
                            measurements: { ...plan.measurements, [id]: m },
                          })
                        )
                          setNotice("Space check saved");
                      }}
                    >
                      Save updated space check
                    </Button>
                  </>
                )}
              <Link
                className={primaryActionClass + " workflow-primary"}
                href={contextPath("/doorway", id)}
              >
                Check doorway
                <ArrowRight size={18} aria-hidden />
              </Link>
              <button
                type="button"
                className="text-action"
                onClick={() => go("results", "summary")}
              >
                View planning summary
              </button>
            </section>
          )}
          {view === "summary" && (
            <PlanningSummary plan={plan} id={id} onEdit={(s) => go(s)} />
          )}
          <PlanningAI
            key={id}
            onEdit={() => go("equipment")}
            guided
            screen={view}
            onView={(next) => go("results", next)}
            plan={plan}
            id={id}
            m={plan.measurements[id] ?? m}
            onApply={(orientation) => {
              edit({ ...m, orientation });
              go("access");
            }}
          />
        </>
      )}
      <div hidden={step !== "room"}>
        <RoomAnalysis key={id} id={id} />
      </div>
      {step === "room" && (
        <Button
          form="space-measurements"
          type="submit"
          className="workflow-primary"
        >
          Continue to access space
          <ArrowRight size={18} aria-hidden />
        </Button>
      )}
      {step !== "equipment" && (step !== "results" || view === "result") && (
        <button
          type="button"
          className="text-action mt-5"
          onClick={() =>
            go(
              step === "results"
                ? "access"
                : spaceSteps[spaceSteps.indexOf(step) - 1],
            )
          }
        >
          Back to{" "}
          {step === "room"
            ? "equipment"
            : step === "access"
              ? "room size"
              : "access space"}
        </button>
      )}
    </div>
  );
}
