"use client";
import { PlanningAI } from "../ai/planning";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, primaryActionClass } from "@/components/ui/button";
import { Disclosure, Metrics } from "../planning/visual-ui";
import { usePlan } from "./use-plan";
import { readPlan, resolveEquipment } from "./store";
import { checkDoorway } from "./engine";
import {
  EquipmentSelect,
  Field,
  Status,
  number,
  useEquipmentId,
  PlanningLinks,
} from "./ui";
import type { DoorwayInput } from "./types";
import { contextPath } from "../planning/assets";
import { DoorwayDiagram } from "./diagrams";
export function DoorwayCheck() {
  const { plan, ready, update, saved, warning } = usePlan();
  const [id, choose] = useEquipmentId(plan);
  const [d, setD] = useState<DoorwayInput>({}),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      setD(readPlan().doorways[id] ?? {});
      setLoaded(id);
    }, 0);
    return () => clearTimeout(t);
  }, [id]);
  const r = checkDoorway(d);
  if (!ready || loaded !== id)
    return <p role="status">Loading doorway check…</p>;
  function save(e: React.SubmitEvent) {
    e.preventDefault();
    if (r.state === "Measurements required") {
      setError(
        "Enter valid measured widths, choose the actual transport configuration and confirm the measurements.",
      );
      return;
    }
    const optional = { ...plan.optional[id] };
    delete optional.doorway;
    update({
      ...plan,
      selected: plan.selected.includes(id)
        ? plan.selected
        : [...plan.selected, id],
      doorways: { ...plan.doorways, [id]: d },
      optional: { ...plan.optional, [id]: optional },
    });
    setError("");
  }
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
      <p className="eyebrow">DELIVERY PREPARATION</p>
      <h1 className="text-h1 font-semibold">Doorway Check</h1>
      <p className="safety-note my-4">
        Preliminary straight-width comparison only. Not a complete
        delivery-route, turning or safety assessment.
      </p>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <form
          id="doorway-measurements"
          className="panel space-y-4"
          onSubmit={save}
        >
          <EquipmentSelect plan={plan} id={id} onChange={choose} />
          <Field
            label="Clear doorway width (cm)"
            value={d.doorwayWidth}
            required
            onChange={(v) =>
              setD({ ...d, doorwayWidth: number(v), confirmed: false })
            }
          />
          <label className="block text-small">
            Transportation configuration
            <select
              aria-label="Transportation configuration"
              className="field"
              required
              value={d.configuration ?? ""}
              onChange={(e) =>
                setD({
                  ...d,
                  configuration: e.target
                    .value as DoorwayInput["configuration"],
                  transportWidth: undefined,
                  confirmed: false,
                })
              }
            >
              <option value="">Choose the actual configuration</option>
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
            value={d.transportWidth}
            required
            onChange={(v) =>
              setD({ ...d, transportWidth: number(v), confirmed: false })
            }
          />
          <Field
            label="Optional extra width allowance (cm)"
            value={d.extra}
            onChange={(v) => setD({ ...d, extra: number(v) })}
          />
          <p className="text-caption text-muted">
            Blank extra allowance means 0 cm, not a recommendation. We never
            assume equipment folds or disassembles.
          </p>
          <label className="flex min-h-12 items-start gap-3 text-small">
            <input
              type="checkbox"
              checked={d.confirmed === true}
              onChange={(e) => setD({ ...d, confirmed: e.target.checked })}
            />
            I confirmed the doorway width and actual transport width for this
            configuration.
          </label>
          <Button type="submit">Save doorway check</Button>
          <button
            type="button"
            className="block min-h-11 text-small text-accent underline"
            onClick={() =>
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
            }
          >
            Mark doorway check not applicable
          </button>
          {error && (
            <p role="alert" className="text-error text-small">
              {error}
            </p>
          )}
          {warning && (
            <p role="alert" className="text-error text-small">
              {warning}
            </p>
          )}
          {saved > 0 && !warning && (
            <p role="status" className="saved-feedback text-success text-small">
              Doorway planning saved
            </p>
          )}
        </form>
        <section className="panel">
          <h2 className="mb-4 text-h3 font-semibold">
            {resolveEquipment(plan, id)?.name}
          </h2>
          {plan.optional[id]?.doorway === "na" && (
            <p className="safety-note mb-4">
              Marked not applicable by you. Saving a new check clears this flag.
            </p>
          )}
          <Status
            text={r.state}
            tone={
              r.state === "Width fits"
                ? "success"
                : r.state === "Width does not fit"
                  ? "error"
                  : "review"
            }
          />
          <DoorwayDiagram input={d} />
          <Metrics
            values={[
              [
                "Doorway",
                d.doorwayWidth !== undefined ? `${d.doorwayWidth} cm` : "—",
              ],
              [
                "Transport",
                d.transportWidth !== undefined ? `${d.transportWidth} cm` : "—",
              ],
              ["Extra", `${d.extra ?? 0} cm`],
            ]}
          />
          {r.remaining !== null && (
            <Metrics
              values={[
                ["Required width", `${r.required} cm`],
                ["Remaining total width", `${r.remaining.toFixed(1)} cm`],
              ]}
            />
          )}
          <p className="text-small text-muted">
            {r.state === "Width fits"
              ? "The selected widths leave spare total width. Confirm the full route and handling with your supplier."
              : r.state === "No spare width"
                ? "The widths are equal. There is no spare width; review practical handling with your supplier."
                : r.state === "Width does not fit"
                  ? "The required width exceeds this opening. Review the actual configuration or route with your supplier."
                  : "Measured and confirmed transport dimensions are required."}
          </p>
          <Disclosure title="What this check cannot establish">
            <p>
              This does not assess height, depth, corners, stairs, thresholds,
              handrails, assembly, lifting, caregivers or safe use. Total spare
              width is not guaranteed clearance on either side. Confirm
              equipment configuration, transport and the complete route with the
              supplier.
            </p>
          </Disclosure>
          <PlanningLinks id={id} />
          <Link
            className={primaryActionClass + " mt-4"}
            href={contextPath("/my-plan", id)}
          >
            Review My Plan
          </Link>
        </section>
      </div>
      <PlanningAI
        key={id}
        plan={{ ...plan, doorways: { ...plan.doorways, [id]: d } }}
        id={id}
      />
    </>
  );
}
