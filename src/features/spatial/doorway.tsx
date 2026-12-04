"use client";
import { stable } from "../ai/contracts";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DoorwayWidthDiagram } from "./doorway-diagram";
import { ArrowLeft } from "lucide-react";
import { Button, primaryActionClass } from "@/components/ui/button";
import { Disclosure } from "../planning/visual-ui";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { contextPath } from "../planning/assets";
import { usePlan } from "./use-plan";
import { readPlan, resolveEquipment } from "./store";
import { checkDoorway } from "./engine";
import { EquipmentSelect, Field, number, useEquipmentId } from "./ui";
import type { DoorwayInput } from "./types";
import { DoorMeasurementGuide, MeasurementBars } from "./planning-visuals";
import { displayCm, spacePath } from "./workflow";
export function DoorwayCheck() {
  const q = useSearchParams();
  const resultView = q.get("view") === "result";
  function goResult(show: boolean) {
    const params = new URLSearchParams(window.location.search);
    if (show) params.set("view", "result");
    else params.delete("view");
    window.history.pushState(null, "", `/doorway?${params}`);
    setTimeout(() => {
      document.querySelector<HTMLElement>(".doorway-workflow h1")?.focus();
      window.scrollTo({ top: 0, behavior: "instant" });
    }, 0);
  }
  const { plan, ready, update, saved, warning } = usePlan(),
    [id, choose] = useEquipmentId(plan);
  const [d, setD] = useState<DoorwayInput>({}),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [choosing, setChoosing] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      let draft: DoorwayInput = readPlan().doorways[id] ?? {};
      try {
        const raw = JSON.parse(
          localStorage.getItem(`ruang:doorway-draft:v1:${id}`) ?? "null",
        );
        if (raw && typeof raw === "object" && !Array.isArray(raw))
          draft = { ...draft, ...raw };
      } catch {}
      setD(draft);
      setLoaded(id);
      setError("");
    }, 0);
    return () => clearTimeout(t);
  }, [id]);
  const r = checkDoorway(d),
    item = resolveEquipment(plan, id),
    dirty =
      stable({ extra: 0, ...d }) !== stable({ extra: 0, ...plan.doorways[id] });
  function edit(next: DoorwayInput) {
    setD(next);
    setError("");
    try {
      localStorage.setItem(
        `ruang:doorway-draft:v1:${id}`,
        JSON.stringify(next),
      );
    } catch {
      setError(
        "Draft could not be saved. Keep this page open until you save your check.",
      );
    }
  }
  function save(e: React.SubmitEvent) {
    e.preventDefault();
    if (r.state === "Measurements required") {
      setError(
        "Enter valid widths, choose the actual transport configuration and confirm the measurements.",
      );
      return;
    }
    const optional = { ...plan.optional[id] };
    delete optional.doorway;
    if (
      update({
        ...plan,
        selected: plan.selected.includes(id)
          ? plan.selected
          : [...plan.selected, id],
        doorways: { ...plan.doorways, [id]: d },
        optional: { ...plan.optional, [id]: optional },
      })
    )
      goResult(true);
  }
  if (!ready || loaded !== id)
    return <p role="status">Loading doorway check…</p>;
  if (!item)
    return (
      <>
        <h1 className="text-h1 font-semibold">Equipment not found</h1>
        <Link className="secondary mt-4" href="/equipment">
          Choose equipment on this device
        </Link>
      </>
    );
  return (
    <div className="planning-workflow doorway-workflow">
      <Link href={spacePath(id, "results")} className="text-action mb-4">
        <ArrowLeft size={18} aria-hidden />
        Space check
      </Link>
      <h1 tabIndex={-1} className="text-h1 font-semibold">
        {resultView ? "Doorway result" : "Doorway check"}
      </h1>
      <p className="workflow-description">
        Compare the clear opening with the actual transport width.
      </p>
      <div className="workflow-equipment">
        <EquipmentThumbnail
          id={id}
          image={item.referenceImage}
          name={item.name}
          className="h-14 w-14"
        />
        <div>
          <p className="font-semibold">{item.name}</p>
          <p className="text-caption text-muted">Selected equipment</p>
        </div>
        <button
          className="text-action"
          onClick={() => {
            setChoosing(!choosing);
            if (resultView) goResult(false);
          }}
        >
          Change
        </button>
      </div>
      {resultView ? (
        <section className="doorway-saved-result">
          {plan.optional[id]?.doorway === "na" ? (
            <div className="doorway-width-result">
              <h2 className="result-value">Not applicable</h2>
              <p>Marked not applicable by you. This is not a passed check.</p>
            </div>
          ) : (
            (() => {
              const input = plan.doorways[id],
                result = checkDoorway(input);
              return result.remaining === null ? (
                <p className="safety-note">
                  Measurements incomplete. Confirm widths and the actual
                  transport configuration.
                </p>
              ) : (
                <>
                  <div
                    className={`doorway-width-result ${result.remaining < 0 ? "summary-attention" : "summary-positive"}`}
                  >
                    <h2 className="result-value">
                      {result.remaining < 0
                        ? `${displayCm(-result.remaining)} cm shortfall`
                        : result.remaining === 0
                          ? "No spare width"
                          : "Width fits"}
                    </h2>
                    <p>
                      {result.remaining < 0
                        ? "Width does not fit."
                        : result.remaining === 0
                          ? "The widths match exactly."
                          : `${displayCm(result.remaining)} cm remaining.`}
                    </p>
                  </div>
                  <DoorwayWidthDiagram input={input} />
                  <MeasurementBars
                    available={input.doorwayWidth!}
                    required={result.required!}
                    labels={["Available width", "Required width"]}
                  />
                  <div className="doorway-metrics">
                    <p>
                      <strong>{input.transportWidth} cm</strong>Transport
                    </p>
                    <span aria-hidden>+</span>
                    <p>
                      <strong>{input.extra ?? 0} cm</strong>Extra allowance
                    </p>
                  </div>
                  <p className="safety-note">
                    Straight-width check only. Review the full route and
                    transport configuration with your supplier.
                  </p>
                </>
              );
            })()
          )}
          <Link
            className={primaryActionClass + " workflow-primary"}
            href={contextPath("/compare", id)}
          >
            Compare equipment
          </Link>
          <button className="secondary" onClick={() => goResult(false)}>
            Edit measurements
          </button>
          <Link
            className="text-action"
            href={spacePath(id, "results", "summary")}
          >
            Continue to planning results
          </Link>
          <Link className="secondary" href="/my-plan">
            Review My Plan
          </Link>
        </section>
      ) : (
        <>
          <form
            id="doorway-measurements"
            className="workflow-step"
            onSubmit={save}
          >
            {choosing && (
              <EquipmentSelect
                plan={plan}
                id={id}
                onChange={(next) => {
                  choose(next);
                  goResult(false);
                }}
              />
            )}
            <DoorMeasurementGuide width={d.doorwayWidth} />
            <div className="workflow-fields">
              <Field
                label="Clear doorway width (cm)"
                displayLabel="Door width"
                unit="cm"
                value={d.doorwayWidth}
                required
                onChange={(v) =>
                  edit({ ...d, doorwayWidth: number(v), confirmed: false })
                }
              />
              <label>
                Configuration
                <select
                  className="field"
                  aria-label="Delivery setup"
                  required
                  value={d.configuration ?? ""}
                  onChange={(e) =>
                    edit({
                      ...d,
                      configuration: e.target
                        .value as DoorwayInput["configuration"],
                      transportWidth: undefined,
                      confirmed: false,
                    })
                  }
                >
                  <option value="">Choose actual configuration</option>
                  <option value="assembled">Fully assembled</option>
                  <option value="folded">Folded (confirm with supplier)</option>
                  <option value="disassembled">
                    Disassembled (confirm with supplier)
                  </option>
                  <option value="custom">Custom configuration</option>
                </select>
              </label>
              <Field
                label="Equipment transport width (cm)"
                displayLabel="Transport width"
                unit="cm"
                value={d.transportWidth}
                required
                onChange={(v) =>
                  edit({ ...d, transportWidth: number(v), confirmed: false })
                }
              />
              <div className="doorway-extra">
                <Field
                  label="Optional extra width allowance (cm)"
                  displayLabel="Extra width"
                  unit="cm"
                  value={d.extra}
                  onChange={(v) => edit({ ...d, extra: number(v) })}
                />
                <p>
                  Blank means 0 cm, not a recommendation. We never assume
                  equipment folds or disassembles.
                </p>
              </div>
              <label className="workflow-confirm">
                <input
                  type="checkbox"
                  checked={d.confirmed === true}
                  onChange={(e) => edit({ ...d, confirmed: e.target.checked })}
                />
                I confirmed the doorway width and actual transport width for
                this configuration.
              </label>
            </div>
            <p className="safety-note">
              Width check only. Actual transport configuration must be
              confirmed.
            </p>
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
            <Button
              className="workflow-primary"
              type="submit"
            >
              Check & save
            </Button>
            {saved > 0 && !warning && !dirty && (
              <p role="status" className="saved-feedback text-success">
                Doorway planning saved
              </p>
            )}
          </form>
          <button
            className="secondary w-full mt-4"
            onClick={() => {
              if (
                update({
                  ...plan,
                  selected: plan.selected.includes(id)
                    ? plan.selected
                    : [...plan.selected, id],
                  optional: {
                    ...plan.optional,
                    [id]: { ...plan.optional[id], doorway: "na" },
                  },
                })
              )
                goResult(true);
            }}
          >
            Mark as not applicable
          </button>
        </>
      )}
      <Disclosure title="What this check cannot establish">
        <p>
          This does not assess height, depth, corners, stairs, thresholds,
          lifting or safe use. Spare width is not guaranteed clearance on either
          side.
        </p>
      </Disclosure>
      <p className="workflow-limitation">
        Planning support, not a safety or delivery guarantee.
      </p>
    </div>
  );
}
