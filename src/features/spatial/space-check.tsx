"use client";
import { RoomMeasurementGuide } from "./measurement-guide";
import { SavedDoorwaySummary } from "./doorway-summary";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { contextPath } from "../planning/assets";
import { SectionHeading } from "@/components/ui/section-heading";
import { PlanningAI } from "../ai/planning";
import { RoomAnalysis } from "../ai/room";
import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import { Button, primaryActionClass } from "@/components/ui/button";
import { Metrics, Disclosure } from "../planning/visual-ui";
import { usePlan } from "./use-plan";
import { readPlan, resolveEquipment } from "./store";
import { assessPlanning, safePlanning } from "./engine";
import {
  blankAllowances,
  purposes,
  sides,
  type SpatialMeasurements,
} from "./types";
import {
  Field,
  PhysicalFields,
  EquipmentSelect,
  Status,
  number,
  useEquipmentId,
  PlanningLinks,
} from "./ui";
import { SpatialDiagram } from "./diagrams";
function restore(id: string): SpatialMeasurements {
  const saved = readPlan().measurements[id] ?? {};
  try {
    const raw = JSON.parse(
      localStorage.getItem(`ruang:fit-draft:v1:${id}`) ?? "null",
    );
    if (raw && typeof raw === "object") {
      const draft = { ...raw };
      for (const key of [
        "width",
        "depth",
        "height",
        "roomWidth",
        "roomDepth",
        "clearance",
      ])
        if (typeof draft[key] === "string") draft[key] = number(draft[key]);
      if (typeof draft.confirmed === "string")
        draft.confirmed = draft.confirmed === "true";
      return { ...saved, ...draft, mode: draft.mode ?? saved.mode ?? "basic" };
    }
  } catch {}
  return { mode: "basic", orientation: "auto", ...saved };
}
export function SpaceCheck({
  initialEquipmentId,
}: { initialEquipmentId?: string } = {}) {
  const { plan, ready, warning, saved, update } = usePlan();
  const [id, choose] = useEquipmentId(plan, initialEquipmentId);
  const [m, setM] = useState<SpatialMeasurements>({
      mode: "basic",
      orientation: "auto",
    }),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      setM(restore(id));
      setLoaded(id);
      setError("");
    }, 0);
    return () => clearTimeout(t);
  }, [id]);
  const r = loaded === id ? safePlanning(m) : null;
  function edit(next: SpatialMeasurements) {
    setM(next);
    setError("");
    try {
      localStorage.setItem(`ruang:fit-draft:v1:${id}`, JSON.stringify(next));
    } catch {
      setError(
        "Draft could not be saved. Keep this page open until you save or export your plan.",
      );
    }
  }
  function submit(e: React.SubmitEvent) {
    e.preventDefault();
    try {
      assessPlanning(m);
      update({
        ...plan,
        selected: plan.selected.includes(id)
          ? plan.selected
          : [...plan.selected, id],
        measurements: { ...plan.measurements, [id]: m },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check your measurements.");
    }
  }
  if (!ready || loaded !== id)
    return <p role="status">Loading measurements…</p>;
  if (!resolveEquipment(plan, id))
    return (
      <>
        <h1 className="text-h1 font-semibold">Equipment not found</h1>
        <Link className="secondary mt-4" href="/equipment">
          Choose equipment on this device
        </Link>
      </>
    );
  return (
    <>
      <h1 className="text-h1 font-semibold">Check your space</h1>
      <p className="safety-note my-4">
        Footprint planning only — not clinical safety, accessibility or delivery
        clearance.
      </p>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <form
          id="space-measurements"
          className="panel planning-form space-y-4"
          onSubmit={submit}
        >
          <div className="selected-equipment-row mb-4">
            <EquipmentThumbnail id={id} className="h-14 w-14" />
            <div className="min-w-0 flex-1">
              <EquipmentSelect plan={plan} id={id} onChange={choose} />
            </div>
          </div>
          <section className="measurement-section !mt-0 !border-0 !pt-0">
            <SectionHeading
              step={1}
              title="Equipment size"
              description="Use external dimensions from your supplier or a physical measurement."
            />
            <PhysicalFields m={m} set={edit} compact />
          </section>
          <section className="measurement-section">
            <SectionHeading
              step={2}
              title="Room size"
              description="Measure the clear rectangle you plan to use."
            />
            <div className="room-input-layout">
              <RoomMeasurementGuide width={m.roomWidth} depth={m.roomDepth} />
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Available floor width (cm)"
                  value={m.roomWidth}
                  onChange={(v) => edit({ ...m, roomWidth: number(v) })}
                  required
                />
                <Field
                  label="Available floor depth (cm)"
                  value={m.roomDepth}
                  onChange={(v) => edit({ ...m, roomDepth: number(v) })}
                  required
                />
              </div>
            </div>
          </section>
          <details
            className="measurement-section access-disclosure"
            open={m.mode === "advanced" || undefined}
          >
            <summary className="min-h-11 cursor-pointer font-semibold">
              Access allowances & orientation
            </summary>
            <SectionHeading
              step={3}
              title="Extra space"
              description="Choose a footprint check or include your own access allowances."
            />
            <fieldset className="space-y-3">
              <legend className="mb-2 text-small font-semibold">
                Planning mode
              </legend>
              {[
                ["basic", "Basic Footprint Check"],
                ["advanced", "Advanced Space Planning"],
              ].map(([value, label]) => (
                <label
                  className="flex min-h-11 items-center gap-3 text-small"
                  key={value}
                >
                  <input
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
            {m.mode === "advanced" && (
              <>
                <p className="text-caption text-muted">
                  Allowances are your choices, not medical/legal
                  recommendations. Enter each side, including 0 where none is
                  intended. Sides are relative to equipment at 0°.
                </p>
                {sides.map((side) => (
                  <div key={side} className="allowance-pair">
                    <Field
                      label={`${side[0].toUpperCase() + side.slice(1)} allowance (cm)`}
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
                    <label className="text-caption">
                      {side} purpose
                      <select
                        aria-label={`${side} purpose`}
                        className="field !text-small"
                        value={
                          m.allowances?.[side]?.purpose ?? "Custom allowance"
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
                <label className="flex min-h-12 items-start gap-3 text-small">
                  <input
                    type="checkbox"
                    checked={m.allowancesConfirmed === true}
                    onChange={(e) =>
                      edit({ ...m, allowancesConfirmed: e.target.checked })
                    }
                  />
                  I entered and reviewed all four selected allowances.
                </label>
              </>
            )}
            <label className="block text-small">
              Orientation
              <select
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
            <Disclosure title="Orientation and source details">
              <p>
                Clockwise rotation maps original front → left, rear → right,
                right → front and left → rear. Labels and values move with the
                equipment; no model stretching.
              </p>
              <Field
                label="Source checked on"
                type="date"
                value={m.sourceDate}
                onChange={(v) => edit({ ...m, sourceDate: v })}
              />
            </Disclosure>
          </details>
          <Button className="w-full" type="submit">
            Save to My Plan
          </Button>
          {error && (
            <p role="alert" className="text-small text-error">
              {error}
            </p>
          )}
          {warning && (
            <p role="alert" className="text-small text-error">
              {warning}
            </p>
          )}
          {saved > 0 && !warning && (
            <p role="status" className="saved-feedback text-small text-success">
              Space check saved
            </p>
          )}
        </form>
        <section className="panel space-results">
          <SectionHeading step={4} title="Space check results" />
          <h2 className="text-h3 font-semibold">
            {resolveEquipment(plan, id)?.name} footprint
          </h2>
          {r ? (
            <div className="result-enter">
              <div
                className={`footprint-result my-4 space-y-2 ${r.footprintFits ? "is-fit" : "is-overflow"}`}
              >
                <Status
                  tone={r.footprintFits ? "success" : "error"}
                  text={`Equipment footprint: ${r.footprintFits ? "Fits" : "Does not fit"}`}
                />
                <p className="text-small">
                  Room: {m.roomWidth} × {m.roomDepth} cm
                  <br />
                  Equipment: {r.width} × {r.depth} cm
                </p>
                {r.advanced && (
                  <Status
                    tone={
                      !r.reviewed
                        ? "review"
                        : r.allowanceFits
                          ? "success"
                          : "error"
                    }
                    text={`Selected allowances: ${!r.reviewed ? "Review required" : r.allowanceFits ? "Fit" : "Do not fit"}`}
                  />
                )}
              </div>
              {r.footprintFits && r.advanced && r.allowanceFits === false && (
                <p className="safety-note">
                  The equipment fits within your available floor area, but the
                  selected access allowances require more space.
                </p>
              )}
              <button
                type="button"
                className="secondary mt-3"
                onClick={() =>
                  edit({
                    ...m,
                    orientation:
                      r.orientation === "rotated" ? "original" : "rotated",
                  })
                }
              >
                <RotateCw size={17} />
                Rotate 90°
              </button>
              <SpatialDiagram
                compact
                m={m}
                r={r}
                id={resolveEquipment(plan, id)?.category ?? id}
              />
              {r.advanced && !r.reviewed && (
                <p className="safety-note my-3">
                  Required sizes are provisional until all four allowances are
                  entered and reviewed.
                </p>
              )}
              <Metrics
                values={[
                  ["Required width", `${r.requiredWidth} cm`],
                  ["Required depth", `${r.requiredDepth} cm`],
                  ["Orientation", r.orientation === "rotated" ? "90°" : "0°"],
                ]}
              />
              <Metrics
                values={[
                  ["Unused width", `${r.unusedWidth.toFixed(1)} cm`],
                  ["Unused depth", `${r.unusedDepth.toFixed(1)} cm`],
                ]}
              />
              <p className="text-caption text-muted">
                Total unused extents, not guaranteed clearance on each side.
                Negative values show overflow. Preview uses current inputs; save
                to include changes in your report.
              </p>
            </div>
          ) : (
            <p className="my-4 text-small text-muted">
              Measurements required. Enter valid floor and confirmed physical
              equipment dimensions.
            </p>
          )}
          <SavedDoorwaySummary
            input={plan.doorways[id]}
            action={saved === 0}
            id={id}
            notApplicable={plan.optional[id]?.doorway === "na"}
          />
          <a href="#space-measurements" className="text-action mt-3">
            Edit measurements
          </a>
          {saved > 0 && !warning && (
            <Link
              className={primaryActionClass + " mt-4"}
              href={contextPath("/doorway", id)}
            >
              Check doorway
            </Link>
          )}
          <PlanningLinks id={id} omitPaths={["/doorway"]} />
          <Link href="/my-plan" className="secondary mt-4">
            Review My Plan
          </Link>
          <PlanningAI
            key={`ai-${id}`}
            plan={plan}
            id={id}
            m={m}
            onApply={(orientation) => edit({ ...m, orientation })}
          />
        </section>
      </div>
      <RoomAnalysis key={id} id={id} />
    </>
  );
}
