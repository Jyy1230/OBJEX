"use client";
import { readSession, writeSession, savedPlanPath } from "./session";
import { sideText, purposeText, arrangementText } from "./control-copy";
import { stable } from "../ai/contracts";
import { catalogueMeasurements } from "../planning/default-measurements";
import { ProductInfo, SupplierLink } from "../planning/product-info";
import { PlanningAI } from "../ai/planning";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Plus, Bed, Pencil } from "lucide-react";
import { Button, primaryActionClass } from "@/components/ui/button";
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
import { compareSpatial } from "./engine";
import { Field, number, useEquipmentId } from "./ui";
import { contextPath } from "../planning/assets";
import {
  comparisonCriteriaError,
  comparisonDraftKey,
  comparisonView,
} from "./comparison-workflow";
import { ComparisonStatuses } from "./comparison-result";
import { AccessDirectionGuide, RoomSizeGuide } from "./planning-visuals";
import { SpatialDiagram } from "./diagrams";
import { displayCm } from "./workflow";
export function Compare() {
  const router = useRouter();
  const { plan, ready, update, warning } = usePlan(),
    [id] = useEquipmentId(plan),
    q = useSearchParams(),
    view = comparisonView(q.get("view")),
    resume = q.get("resume") === "true",
    draftKey = `${comparisonDraftKey}:${id}`;
  const [category, setCategory] = useState("Hospital Beds"),
    [left, setLeft] = useState(""),
    [right, setRight] = useState(""),
    [loaded, setLoaded] = useState(""),
    [scenario, setScenario] = useState<SpatialMeasurements>({
      mode: "basic",
      orientation: "auto",
    }),
    [error, setError] = useState(""),
    [choosing, setChoosing] = useState<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const p = readPlan(),
        item = resolveEquipment(p, id);
      let draft: {
        category?: string;
        left?: string;
        right?: string;
        scenario?: SpatialMeasurements;
      } = {};
      try {
        draft = readSession<typeof draft>(draftKey) ?? {};
      } catch {}
      const cat = equipmentCategories.includes(
          draft.category as (typeof equipmentCategories)[number],
        )
          ? draft.category!
          : (item?.category ?? "Hospital Beds"),
        options = allEquipment(p).filter((x) => x.category === cat);
      setCategory(cat);
      const selectedLeft = options.some((x) => x.id === draft.left)
        ? draft.left!
        : options.some((x) => x.id === id)
          ? id
          : (options[0]?.id ?? "");
      setLeft(selectedLeft);
      setRight(
        options.some((x) => x.id === draft.right) &&
          draft.right !== selectedLeft
          ? draft.right!
          : (options.find((x) => x.id !== selectedLeft)?.id ?? ""),
      );
      setScenario(
        draft.scenario && typeof draft.scenario === "object"
          ? draft.scenario
          : resume
            ? (p.scenario ?? {
                ...p.measurements[id],
                mode: p.measurements[id]?.mode ?? "basic",
                orientation: "auto",
              })
            : { mode: "basic", orientation: "auto" },
      );
      setLoaded(draftKey);
    }, 0);
    return () => clearTimeout(t);
  }, [ready, id, resume, draftKey]);
  useEffect(() => {
    if (loaded !== draftKey) return;
    try {
      writeSession(draftKey, { category, left, right, scenario });
    } catch {
      /* Current screen remains usable without storage. */
    }
  }, [loaded, category, left, right, scenario, draftKey]);
  function go(next: string, option?: string) {
    const query = new URLSearchParams(window.location.search);
    query.set("view", next);
    if (option) query.set("option", option);
    else query.delete("option");
    window.history.pushState(null, "", `/compare?${query}`);
    setError("");
    setTimeout(() => {
      document.querySelector<HTMLElement>(".comparison-workflow h1")?.focus();
      window.scrollTo({ top: 0, behavior: "instant" });
    }, 0);
  }
  const available = allEquipment(plan).filter((x) => x.category === category),
    selected = [left, right].map((x) => resolveEquipment(plan, x));
  const insights = compareSpatial(
    selected
      .filter((x) => x !== undefined)
      .map((x) => ({
        id: x.id,
        category: x.category,
        measurements: catalogueMeasurements(x.id, plan.measurements[x.id]),
        doorway:
          plan.optional[x.id]?.doorway === "na"
            ? undefined
            : plan.doorways[x.id],
      })),
    scenario,
  );
  const criteriaError = comparisonCriteriaError(scenario),
    selectionValid = Boolean(
      left &&
      right &&
      left !== right &&
      selected.every((x) => x?.category === category),
    ),
    canCompare = selectionValid && !criteriaError;
  const detailId = q.get("option"),
    detail = selected.find((x) => x?.id === detailId),
    row = insights.rows.find((x) => x.id === detail?.id);
  function chooseCategory(cat: string) {
    setCategory(cat);
    const options = allEquipment(plan).filter((x) => x.category === cat);
    setLeft(options[0]?.id ?? "");
    setRight(options[1]?.id ?? "");
    setChoosing(null);
  }
  function save(e: React.SubmitEvent) {
    e.preventDefault();
    if (criteriaError) {
      setError(criteriaError);
      return;
    }
    if (update({ ...plan, scenario })) go("setup");
  }
  function prefer(itemId: string) {
    if (!canCompare) return;
    if (
      update({
        ...plan,
        preferred: itemId,
        selected: plan.selected.includes(itemId)
          ? plan.selected
          : [...plan.selected, itemId],
      })
    )
      go("details", itemId);
  }
  function selection(index: number) {
    const item = selected[index],
      current = index === 0 ? left : right,
      other = index === 0 ? right : left;
    return (
      <article
        key={index}
        className="comparison-choice"
        data-option={index}
        data-testid="compare-option-card"
      >
        <span className={`option-tag option-${index}`}>
          Option {index === 0 ? "A" : "B"}
        </span>
        {item ? (
          <>
            <div className="comparison-choice-heading">
              <EquipmentThumbnail
                id={item.id}
                image={item.referenceImage}
                name={item.name}
                className="comparison-choice-image"
                sizes="(min-width:768px) 360px, 85vw"
              />
              <div>
                <h2>{item.name}</h2>
                <ProductInfo id={item.id} compact supplierAction={false} />
              </div>
            </div>
            <div className="comparison-card-actions">
              <Button
                onClick={() => setChoosing(choosing === index ? null : index)}
              >
                Change equipment
              </Button>
              <SupplierLink id={item.id} />
            </div>
          </>
        ) : (
          <div className="comparison-empty">
            <Bed size={64} aria-hidden />
            <h2>Add a second option</h2>
            <p>Choose another entry in {category.toLowerCase()} to compare.</p>
            <button
              className={
                available.some((x) => x.id !== other)
                  ? "secondary"
                  : "text-action"
              }
              onClick={() => setChoosing(index)}
            >
              Select equipment
            </button>
            <Link
              className="text-action"
              href={`/equipment/custom?new=true&category=${encodeURIComponent(category)}`}
            >
              <Plus size={18} aria-hidden />
              Add custom equipment
            </Link>
          </div>
        )}
        {choosing === index && (
          <label className="block text-small">
            Choose an option
            <select
              className="field"
              aria-label={`Option ${index + 1}`}
              value={current}
              onChange={(e) => {
                if (e.target.value === other) return;
                if (index === 0) setLeft(e.target.value);
                else setRight(e.target.value);
                setChoosing(null);
              }}
            >
              <option value="">Select an option</option>
              {available.map((x) => (
                <option disabled={x.id === other} key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </article>
    );
  }
  const summary = (
    <section className="comparison-shared">
      <div className="comparison-room-icon">
        <RoomSizeGuide />
      </div>
      <div className="comparison-room-summary">
        <h2>
          {scenario.roomWidth && scenario.roomDepth
            ? `Same room · ${scenario.roomWidth} × ${scenario.roomDepth} cm`
            : "Room dimensions needed"}
        </h2>
        <p>
          {scenario.mode === "advanced"
            ? "Equipment + extra space"
            : "Equipment only"}
        </p>
        <p>
          {scenario.orientation === "original"
            ? "Position A"
            : scenario.orientation === "rotated"
              ? "Position B"
              : "Both orientations"}
        </p>
      </div>
      <div className="comparison-shared-copy">
        <p>Both options use the same criteria.</p>
        <p>Individual plans stay unchanged.</p>
        {stable(scenario) !== stable(plan.scenario) && (
          <p className="text-caption">Shared criteria draft</p>
        )}
      </div>
      <button className="secondary" onClick={() => go("criteria")}>
        <Pencil size={17} aria-hidden />
        Edit shared criteria
      </button>
    </section>
  );
  if (!ready || loaded !== draftKey)
    return <p role="status">Loading comparison…</p>;
  return (
    <div className="planning-workflow comparison-workflow">
      <button
        className="text-action mb-4"
        onClick={() =>
          view === "setup"
            ? router.push("/my-plan")
            : go(
                view === "details" || view === "preference"
                  ? "results"
                  : "setup",
              )
        }
      >
        <ArrowLeft size={18} aria-hidden />
        Back
      </button>
      <h1 tabIndex={-1} className="text-h1 font-semibold">
        {view === "criteria"
          ? "Shared planning criteria"
          : view === "details"
            ? "Option details"
            : view === "results" || view === "preference"
              ? "Compare your options"
              : "Compare equipment"}
      </h1>
      {view === "criteria" ? (
        <form className="workflow-step criteria-editor" onSubmit={save}>
          <p>
            The same room and extra space apply to both options. Individual
            plans stay separate.
          </p>
          <div className="criteria-fields">
            <Field
              label="Shared floor width (cm)"
              displayLabel="Width"
              unit="cm"
              value={scenario.roomWidth}
              onChange={(v) =>
                setScenario({ ...scenario, roomWidth: number(v) })
              }
              required
            />
            <Field
              label="Shared floor depth (cm)"
              displayLabel="Depth"
              unit="cm"
              value={scenario.roomDepth}
              onChange={(v) =>
                setScenario({ ...scenario, roomDepth: number(v) })
              }
              required
            />
          </div>
          <label className="block text-small">
            What to check for both options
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
              <option value="basic">Equipment only</option>
              <option value="advanced">Equipment + extra space</option>
            </select>
          </label>
          <label className="block text-small">
            Position for both options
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
              <option value="auto">Try both directions</option>
              <option value="original">Position A</option>
              <option value="rotated">Position B</option>
            </select>
          </label>
          {scenario.mode === "advanced" && (
            <>
              <AccessDirectionGuide category={category} />
              <div className="criteria-fields">
                {sides.map((side) => (
                  <div key={side} className="criteria-allowance">
                    <Field
                      label={`Shared ${sideText(side)} extra space (cm)`}
                      displayLabel={sideText(side)}
                      unit="cm"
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
                    <label className="text-caption">
                      What is this space for?
                      <select
                        className="field"
                        aria-label={`Shared ${sideText(side)}: What is this space for?`}
                        value={
                          scenario.allowances?.[side]?.purpose ?? purposes[4]
                        }
                        onChange={(e) =>
                          setScenario({
                            ...scenario,
                            allowancesConfirmed: false,
                            allowances: {
                              ...(scenario.allowances ?? blankAllowances()),
                              [side]: {
                                ...scenario.allowances?.[side],
                                purpose: e.target.value,
                              },
                            },
                          })
                        }
                      >
                        {purposes.map((p) => (
                          <option key={p} value={p}>
                            {purposeText(p)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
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
                I confirmed extra space on all four sides for both options.
              </label>
            </>
          )}
          <Disclosure title="Optional shared doorway criteria">
            <Field
              label="Shared doorway width (cm)"
              displayLabel="Doorway width"
              unit="cm"
              value={scenario.comparisonDoorwayWidth}
              onChange={(v) =>
                setScenario({ ...scenario, comparisonDoorwayWidth: number(v) })
              }
            />
            <Field
              label="Shared doorway extra space for handling (cm)"
              displayLabel="Extra space for handling"
              unit="cm"
              value={scenario.comparisonDoorwayExtra}
              onChange={(v) =>
                setScenario({ ...scenario, comparisonDoorwayExtra: number(v) })
              }
            />
            <p>
              Each option needs its actual confirmed transport width and
              arrangement. These are never inferred.
            </p>
          </Disclosure>
          <Button className="workflow-primary" type="submit">
            Save shared criteria
          </Button>
        </form>
      ) : view === "details" && detail && row ? (
        <section className="comparison-details">
          <span className="option-tag">
            Option {detail.id === left ? "A" : "B"}
          </span>
          <h2>{detail.name}</h2>
          <ProductInfo id={detail.id} compact />
          <EquipmentThumbnail
            id={detail.id}
            image={detail.referenceImage}
            name={detail.name}
            className="comparison-detail-image"
          />
          <dl className="comparison-dimensions">
            {(["width", "depth", "height"] as const).map((k) => (
              <div key={k}>
                <dt>{k[0].toUpperCase() + k.slice(1)}</dt>
                <dd>
                  {row.measurements[k] ?? "—"}
                  {row.measurements[k] !== undefined ? " cm" : ""}
                </dd>
              </div>
            ))}
          </dl>
          <ComparisonStatuses
            row={row}
            na={plan.optional[detail.id]?.doorway === "na"}
          />
          {row.space && (
            <>
              <SpatialDiagram
                id={detail.id}
                m={{ ...row.measurements, ...scenario }}
                r={row.space}
              />
              <dl className="comparison-facts">
                <div>
                  <dt>Available room</dt>
                  <dd>
                    {scenario.roomWidth} × {scenario.roomDepth} cm
                  </dd>
                </div>
                <div>
                  <dt>Required space</dt>
                  <dd>
                    {displayCm(row.space.requiredWidth)} ×{" "}
                    {displayCm(row.space.requiredDepth)} cm
                  </dd>
                </div>
                <div>
                  <dt>Orientation</dt>
                  <dd>
                    {row.space.orientation === "rotated"
                      ? "Clockwise 90°"
                      : "Original · 0°"}
                  </dd>
                </div>
                <div>
                  <dt>Unused total width/depth</dt>
                  <dd>
                    {displayCm(row.space.unusedWidth)} /{" "}
                    {displayCm(row.space.unusedDepth)} cm
                  </dd>
                </div>
              </dl>
            </>
          )}
          <Disclosure title="Measurements & sources">
            <ProductInfo id={detail.id} />
            <p>
              {row.measurements.confirmed
                ? "User-confirmed width/depth"
                : "Dimensions unconfirmed"}
              . Not independently verified.
            </p>
            <p>Source: {row.measurements.source || "Not supplied"}</p>
            <p>Source date: {row.measurements.sourceDate || "Not supplied"}</p>
            <p>
              Transport arrangement:{" "}
              {arrangementText(row.doorInput?.configuration)}
            </p>
            <p>
              Doorway: {row.doorInput?.doorwayWidth ?? "—"} cm · Transport:{" "}
              {row.doorInput?.transportWidth ?? "—"} cm · Extra:{" "}
              {row.doorInput?.extra ?? 0} cm
            </p>
            <p>
              Required transport:{" "}
              {row.doorway.required === null
                ? "Not assessed"
                : `${displayCm(row.doorway.required)} cm`}
            </p>
          </Disclosure>
          <Disclosure title="Missing information">
            <p>{row.missing.join(". ") || "None under current criteria."}</p>
            {row.measurements.height === undefined && (
              <p>Height not recorded.</p>
            )}
          </Disclosure>
          <Disclosure title="Calculation details">
            <p>{insights.explanation}</p>
            <p>
              {insights.doorwayComparable
                ? "Same opening and extra space for handling for both options."
                : "Doorway criteria are incomplete or differ; they are not used for ranking."}
            </p>
            <p>
              Extra-space purposes:{" "}
              {sides
                .map(
                  (side) =>
                    `${sideText(side)}: ${purposeText(scenario.allowances?.[side]?.purpose ?? "Not entered")}`,
                )
                .join("; ")}
            </p>
          </Disclosure>
          {plan.preferred === detail.id ? (
            <>
              <p className="preferred-confirmation" role="status">
                <CheckCircle2 size={20} aria-hidden />
                Preferred option saved · {detail.name}
              </p>
              <Link
                className={primaryActionClass + " workflow-primary"}
                href="/my-plan"
              >
                Review My Plan
              </Link>
              <button className="text-action" onClick={() => go("preference")}>
                Change preferred option
              </button>
            </>
          ) : (
            <Button
              className="workflow-primary"
              disabled={!canCompare}
              onClick={() => prefer(detail.id)}
            >
              Set as preferred option
            </Button>
          )}
          <Link
            className="secondary"
            href={savedPlanPath(contextPath("/space-fit", detail.id))}
          >
            Edit measurements
          </Link>
          <button className="secondary" onClick={() => go("results")}>
            Back to results
          </button>
        </section>
      ) : view === "results" || view === "preference" ? (
        <>
          {summary}
          {!canCompare ? (
            <>
              <p role="alert" className="safety-note">
                {!selectionValid
                  ? "Choose two different entries in the same category."
                  : criteriaError}
              </p>
              <button className="secondary" onClick={() => go("setup")}>
                Review comparison setup
              </button>
            </>
          ) : (
            <>
              <div className="comparison-options">
                {selected.map((item, index) => {
                  const row = insights.rows.find((x) => x.id === item?.id);
                  return item && row ? (
                    <article
                      key={item.id}
                      className="comparison-option comparison-choice"
                      data-option={index}
                      data-testid="compare-option-card"
                      data-preferred={plan.preferred === item.id}
                    >
                      <span className={`option-tag option-${index}`}>
                        Option {index === 0 ? "A" : "B"}
                      </span>
                      <h2>{item.name}</h2>
                      <ProductInfo id={item.id} compact />
                      <div className="comparison-result-content">
                        <EquipmentThumbnail
                          id={item.id}
                          image={item.referenceImage}
                          name={item.name}
                          className="comparison-result-image"
                        />
                        <div>
                          <p className="comparison-footprint">
                            Physical footprint
                            <strong>
                              {row.measurements.width ?? "—"} ×{" "}
                              {row.measurements.depth ?? "—"} cm
                            </strong>
                          </p>
                          <ComparisonStatuses
                            row={row}
                            na={plan.optional[item.id]?.doorway === "na"}
                          />
                        </div>
                      </div>
                      {plan.preferred === item.id && (
                        <p className="preferred-confirmation">
                          <CheckCircle2 size={18} aria-hidden />
                          Preferred option saved
                        </p>
                      )}
                      <button
                        className="secondary w-full"
                        onClick={() => go("details", item.id)}
                      >
                        View details
                      </button>
                      {view === "preference" && (
                        <Button
                          className="workflow-primary mt-3"
                          onClick={() => prefer(item.id)}
                        >
                          Choose {item.name}
                        </Button>
                      )}
                    </article>
                  ) : null;
                })}
              </div>
              <Disclosure title="Comparison explanation">
                <p>{insights.explanation}</p>
                <p>
                  {insights.doorwayComparable
                    ? "Same doorway opening and extra space for handling."
                    : "Doorway information is missing or differs, so it is not used for ranking."}
                </p>
              </Disclosure>
              {view !== "preference" && (
                <Button
                  className="workflow-primary"
                  onClick={() => go("preference")}
                >
                  Choose preferred option
                </Button>
              )}
              <Link className="secondary mt-3" href="/my-plan">
                Review My Plan
              </Link>
              <PlanningAI
                plan={plan}
                id={left}
                m={scenario}
                comparisonIds={[left, right]}
              />
            </>
          )}
        </>
      ) : (
        <>
          <p className="workflow-description">
            Compare two options in the same room.
          </p>
          <label className="block text-small">
            Equipment category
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
          <div className="comparison-options">
            {selection(0)}
            {selection(1)}
          </div>
          {summary}
          <div className="comparison-bottom-actions">
            {selectionValid && (
              <Link
                className="text-action comparison-custom-action"
                href={`/equipment/custom?new=true&category=${encodeURIComponent(category)}`}
              >
                <Plus size={17} aria-hidden="true" />
                Add custom equipment
              </Link>
            )}
            {!canCompare && (
              <div className="comparison-validation" id="comparison-validation">
                <p className="text-small text-muted">
                  {!selectionValid
                    ? "Choose two different options in this category."
                    : "Enter valid equipment and room dimensions in cm."}
                </p>
                <details className="text-caption text-muted">
                  <summary>Full validation requirements</summary>
                  <p>
                    {criteriaError ||
                      "Confirm valid equipment measurements and shared room criteria."}
                  </p>
                  <p>
                    Equipment and room sizes must be greater than 0 and at most
                    10,000 cm. Equipment + extra space needs all four
                    extra space on all four sides from 0 to 10,000 cm, and confirmation.
                    Keep the actual doorway and extra space for handling
                    requirements in the shared criteria editor.
                  </p>
                </details>
              </div>
            )}
            <Button
              className="workflow-primary"
              disabled={!canCompare}
              aria-describedby={
                !canCompare ? "comparison-validation" : undefined
              }
              onClick={() => go("results")}
            >
              Compare options
            </Button>
            <Link className="secondary" href="/my-plan">
              Review My Plan
            </Link>
          </div>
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
      <p className="workflow-limitation">
        Spatial planning only. Confirm suitability with your care team.
      </p>
    </div>
  );
}
