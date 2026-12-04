"use client";
import { PlanningAI } from "../ai/planning";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Disclosure } from "../planning/visual-ui";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { usePlan } from "./use-plan";
import { allEquipment, readPlan, resolveEquipment } from "./store";
import {
  equipmentCategories,
  blankAllowances,
  sides,
  purposes,
  type SpatialMeasurements,
} from "./types";
import { assessPlanning, compareSpatial } from "./engine";
import { Field, number, useEquipmentId, Status } from "./ui";
import { contextPath } from "../planning/assets";
export function Compare() {
  const { plan, ready, update, warning, saved } = usePlan();
  const [id] = useEquipmentId(plan);
  const [category, setCategory] = useState<string>("Hospital Beds"),
    [left, setLeft] = useState(""),
    [right, setRight] = useState(""),
    [scenario, setScenario] = useState<SpatialMeasurements>({
      mode: "basic",
      orientation: "auto",
    }),
    [error, setError] = useState("");
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const p = readPlan(),
        item = resolveEquipment(p, id);
      const cat = item?.category ?? "Hospital Beds";
      setCategory(cat);
      const candidates = allEquipment(p).filter((x) => x.category === cat);
      setLeft(
        candidates.some((x) => x.id === id) ? id : (candidates[0]?.id ?? ""),
      );
      setRight(candidates.find((x) => x.id !== id)?.id ?? "");
      setScenario(
        p.scenario ?? {
          ...p.measurements[id],
          mode: p.measurements[id]?.mode ?? "basic",
          orientation: "auto",
        },
      );
    }, 0);
    return () => clearTimeout(t);
  }, [ready, id]);
  const available = allEquipment(plan).filter((x) => x.category === category);
  const selected = [left, right].map((id) => resolveEquipment(plan, id));
  const insights = compareSpatial(
    selected
      .filter((x) => x !== undefined)
      .map((x) => ({
        id: x.id,
        category: x.category,
        measurements: plan.measurements[x.id] ?? {},
        doorway:
          plan.optional[x.id]?.doorway === "na"
            ? undefined
            : plan.doorways[x.id],
      })),
    scenario,
  );
  function chooseCategory(cat: string) {
    setCategory(cat);
    const options = allEquipment(plan).filter((x) => x.category === cat);
    setLeft(options[0]?.id ?? "");
    setRight(options[1]?.id ?? "");
  }
  function save(e: React.SubmitEvent) {
    e.preventDefault();
    try {
      assessPlanning({ ...scenario, width: 1, depth: 1, confirmed: true });
      if (
        scenario.comparisonDoorwayWidth !== undefined &&
        (!Number.isFinite(scenario.comparisonDoorwayWidth) ||
          scenario.comparisonDoorwayWidth <= 0)
      )
        throw new Error("Enter a valid shared doorway width.");
      if (
        scenario.comparisonDoorwayExtra !== undefined &&
        (!Number.isFinite(scenario.comparisonDoorwayExtra) ||
          scenario.comparisonDoorwayExtra < 0 ||
          scenario.comparisonDoorwayWidth === undefined)
      )
        throw new Error(
          "Enter a valid extra allowance with a shared doorway width, or clear both optional fields.",
        );
      update({ ...plan, scenario });
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check shared criteria.");
    }
  }
  if (!ready) return <p role="status">Loading comparison…</p>;
  const labels = [
    "Physical size",
    "Footprint",
    "Doorway",
    "Selected allowances",
    "Required size",
    "Unused total width/depth",
    "Confirmation",
    "Missing information",
  ];
  function value(row: (typeof insights.rows)[number], label: string) {
    const m = row.measurements,
      s = row.space;
    return label === "Physical size"
      ? `${m.width ?? "—"} × ${m.depth ?? "—"} × ${m.height ?? "—"} cm`
      : label === "Confirmation"
        ? m.confirmed
          ? "User-confirmed width/depth"
          : "Unconfirmed"
        : label === "Footprint"
          ? s
            ? s.footprintFits
              ? "Fits"
              : "Does not fit"
            : "Measurements needed"
          : label === "Selected allowances"
            ? s
              ? s.advanced
                ? s.reviewed
                  ? s.allowanceFits
                    ? "Fit"
                    : "Do not fit"
                  : "Review required"
                : "Not requested"
              : "Unknown"
            : label === "Required size"
              ? s
                ? `${s.requiredWidth} × ${s.requiredDepth} cm`
                : "Unknown"
              : label === "Unused total width/depth"
                ? s
                  ? `${s.unusedWidth.toFixed(1)} / ${s.unusedDepth.toFixed(1)} cm`
                  : "Unknown"
                : label === "Doorway"
                  ? plan.optional[row.id]?.doorway === "na"
                    ? "Not applicable by user"
                    : row.doorway.state
                  : row.missing.join("; ") || "None under current criteria";
  }
  return (
    <>
      <div className="page-intro">
        <p className="eyebrow">A SHARED SPACE. A CLEARER CHOICE.</p>
        <h1 className="text-h1 font-semibold">Compare your options</h1>
        <p className="mt-2 text-small text-muted">
          Review two options in the same category, using one room and the same
          selected allowances.
        </p>
      </div>
      <p className="safety-note mb-5">
        Spatial planning only. A matching category does not establish clinical
        suitability or confirmed accessibility.
      </p>
      <label className="mb-5 block max-w-sm text-small font-medium">
        Same equipment category
        <select
          aria-label="Same equipment category"
          className="field"
          value={category}
          onChange={(e) => chooseCategory(e.target.value)}
        >
          {equipmentCategories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="grid items-start gap-6 xl:grid-cols-[300px_1fr]">
        <form className="panel space-y-4" onSubmit={save}>
          <h2 className="text-h3 font-semibold">Shared planning criteria</h2>
          <p className="text-caption text-muted">
            Both options use these inputs. Your individual saved room checks
            stay separate.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <Field
              label="Shared floor width (cm)"
              value={scenario.roomWidth}
              onChange={(v) =>
                setScenario({ ...scenario, roomWidth: number(v) })
              }
              required
            />
            <Field
              label="Shared floor depth (cm)"
              value={scenario.roomDepth}
              onChange={(v) =>
                setScenario({ ...scenario, roomDepth: number(v) })
              }
              required
            />
          </div>
          <label className="block text-small">
            Shared planning mode
            <select
              className="field"
              value={scenario.mode ?? "basic"}
              onChange={(e) =>
                setScenario({
                  ...scenario,
                  mode: e.target.value as SpatialMeasurements["mode"],
                  allowances: scenario.allowances ?? blankAllowances(),
                })
              }
            >
              <option value="basic">Basic footprint</option>
              <option value="advanced">With selected allowances</option>
            </select>
          </label>
          <label className="block text-small">
            Shared orientation rule
            <select
              className="field"
              value={scenario.orientation ?? "auto"}
              onChange={(e) =>
                setScenario({
                  ...scenario,
                  orientation: e.target
                    .value as SpatialMeasurements["orientation"],
                })
              }
            >
              <option value="auto">Compare both orientations</option>
              <option value="original">Original only</option>
              <option value="rotated">Clockwise 90° only</option>
            </select>
          </label>
          {scenario.mode === "advanced" && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                {sides.map((side) => (
                  <Field
                    key={side}
                    label={`Shared ${side} allowance (cm)`}
                    value={scenario.allowances?.[side]?.value}
                    required
                    onChange={(v) =>
                      setScenario({
                        ...scenario,
                        allowancesConfirmed: false,
                        allowances: {
                          ...(scenario.allowances ?? blankAllowances()),
                          [side]: {
                            ...scenario.allowances?.[side],
                            value: number(v),
                            purpose:
                              scenario.allowances?.[side]?.purpose ??
                              purposes[4],
                          },
                        },
                      })
                    }
                  />
                ))}
              </div>
              <label className="flex min-h-12 items-start gap-3 text-small">
                <input
                  type="checkbox"
                  checked={scenario.allowancesConfirmed === true}
                  onChange={(e) =>
                    setScenario({
                      ...scenario,
                      allowancesConfirmed: e.target.checked,
                    })
                  }
                />
                I confirmed all four shared allowances.
              </label>
            </>
          )}
          <Disclosure title="Optional shared doorway criteria">
            <Field
              label="Shared doorway width (cm)"
              value={scenario.comparisonDoorwayWidth}
              onChange={(v) =>
                setScenario({ ...scenario, comparisonDoorwayWidth: number(v) })
              }
            />
            <Field
              label="Shared doorway extra allowance (cm)"
              value={scenario.comparisonDoorwayExtra}
              onChange={(v) =>
                setScenario({ ...scenario, comparisonDoorwayExtra: number(v) })
              }
            />
            <p>
              Each option needs its actual confirmed transport width and
              configuration. These are never inferred.
            </p>
          </Disclosure>
          <Button className="w-full" type="submit">
            Save shared criteria
          </Button>
          {error && (
            <p role="alert" className="text-small text-error">
              {error}
            </p>
          )}
        </form>
        <section className="min-w-0" aria-label="Equipment comparison">
          <div className="comparison-options">
            {selected.map((item, index) => {
              const row = insights.rows.find((x) => x.id === item?.id);
              return (
                <article
                  className="panel comparison-option"
                  data-testid="compare-option-card"
                  data-preferred={Boolean(item && plan.preferred === item.id)}
                  key={index}
                >
                  <p className="eyebrow">EQUIPMENT {index === 0 ? "A" : "B"}</p>
                  <label className="block text-small">
                    Choose an option
                    <select
                      aria-label={`Option ${index + 1}`}
                      className="field mb-4"
                      value={index === 0 ? left : right}
                      onChange={(e) =>
                        index === 0
                          ? setLeft(e.target.value)
                          : setRight(e.target.value)
                      }
                    >
                      <option value="">Select an option</option>
                      {available.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {item && row ? (
                    <>
                      <div className="flex items-center gap-4">
                        <EquipmentThumbnail
                          id={item.id}
                          image={item.referenceImage}
                          name={item.custom ? item.name : undefined}
                          className="h-24 w-24 shrink-0"
                        />
                        <div className="min-w-0">
                          <h2 className="text-h3 font-semibold">{item.name}</h2>
                          <p className="mt-1 text-caption text-muted">
                            {item.custom
                              ? "Your equipment"
                              : "Example equipment"}
                          </p>
                        </div>
                      </div>
                      <dl className="comparison-facts">
                        {labels.map((label) => (
                          <div key={label}>
                            <dt>{label}</dt>
                            <dd>
                              {value(row, label)}
                              {label === "Required size" &&
                                row.space &&
                                (row.space.unusedWidth < 0 ||
                                  row.space.unusedDepth < 0) && (
                                  <p className="mt-2 text-caption text-error">
                                    Needs{" "}
                                    {Math.max(
                                      0,
                                      -row.space.unusedWidth,
                                    ).toFixed(1)}{" "}
                                    cm more width and{" "}
                                    {Math.max(
                                      0,
                                      -row.space.unusedDepth,
                                    ).toFixed(1)}{" "}
                                    cm more depth.
                                  </p>
                                )}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-3 text-caption text-muted">
                        Dimensions are user-entered, not independently verified.
                        Smaller equipment is not automatically better.
                      </p>
                      <div className="mt-4 space-y-2">
                        <Button
                          className="w-full"
                          disabled={plan.preferred === item.id}
                          onClick={() =>
                            update({
                              ...plan,
                              preferred: item.id,
                              selected: plan.selected.includes(item.id)
                                ? plan.selected
                                : [...plan.selected, item.id],
                            })
                          }
                        >
                          {plan.preferred === item.id
                            ? "Preferred option saved"
                            : "Choose preferred option"}
                        </Button>
                        <Link
                          className="text-action"
                          href={contextPath("/space-fit", item.id)}
                        >
                          Edit measurements →
                        </Link>
                        <Link
                          className="text-action ml-3"
                          href={contextPath("/doorway", item.id)}
                        >
                          Review doorway →
                        </Link>
                      </div>
                    </>
                  ) : (
                    <div className="py-5 text-small text-muted">
                      <p>
                        Add another real option in this category to compare.
                      </p>
                      <Link
                        className="text-action mt-3"
                        href={`/equipment/custom?category=${encodeURIComponent(category)}`}
                      >
                        Add custom equipment →
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {left && right && left !== right ? (
            <section
              className="comparison-summary panel"
              aria-label="Comparison summary"
            >
              <Status
                text={
                  insights.preferred
                    ? "One option matches selected spatial criteria"
                    : insights.definitive
                      ? "Review the comparison"
                      : "Measurements needed"
                }
                tone={insights.preferred ? "success" : "review"}
              />
              <p className="mt-3 text-small">{insights.explanation}</p>
              <p className="mt-2 text-caption text-muted">
                {insights.doorwayComparable
                  ? "Doorway comparison uses the same opening and extra allowance."
                  : "Doorway information is missing or differs, so it is not used for ranking."}
              </p>
            </section>
          ) : (
            <p className="safety-note mt-4">
              Choose two different entries in this category. Add your own
              measured equipment if the catalogue has no matching alternative.
            </p>
          )}
          <div className="action-row mt-5 flex flex-wrap gap-3">
            <Link
              className="secondary"
              href={`/equipment/custom?category=${encodeURIComponent(category)}`}
            >
              Add custom equipment in this category
            </Link>
            <Link className="secondary" href="/my-plan">
              Review My Plan
            </Link>
          </div>
        </section>
      </div>
      {left && right && left !== right && (
        <PlanningAI
          plan={plan}
          id={left}
          m={scenario}
          comparisonIds={[left, right]}
        />
      )}
      {warning && (
        <p role="alert" className="text-error text-small">
          {warning}
        </p>
      )}
      {saved > 0 && !warning && (
        <p role="status" className="saved-feedback text-success text-small">
          Planning choice saved
        </p>
      )}
    </>
  );
}
