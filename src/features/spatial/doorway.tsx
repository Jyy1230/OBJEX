"use client";
import { stable } from "../ai/contracts";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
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
    update({
      ...plan,
      selected: plan.selected.includes(id)
        ? plan.selected
        : [...plan.selected, id],
      doorways: { ...plan.doorways, [id]: d },
      optional: { ...plan.optional, [id]: optional },
    });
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
  const Icon =
    r.remaining !== null && r.remaining > 0 ? CheckCircle2 : AlertTriangle;
  return (
    <div className="planning-workflow doorway-workflow">
      <Link href={spacePath(id, "results")} className="text-action mb-4">
        <ArrowLeft size={18} aria-hidden />
        Space check
      </Link>
      <h1 className="text-h1 font-semibold">Check the doorway</h1>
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
        <button className="text-action" onClick={() => setChoosing(!choosing)}>
          Change
        </button>
      </div>
      <form id="doorway-measurements" className="workflow-step" onSubmit={save}>
        {choosing && <EquipmentSelect plan={plan} id={id} onChange={choose} />}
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
          <Disclosure title="Extra width allowance (optional)">
            <Field
              label="Optional extra width allowance (cm)"
              displayLabel="Extra width"
              unit="cm"
              value={d.extra}
              onChange={(v) => edit({ ...d, extra: number(v) })}
            />
            <p>
              Blank means 0 cm, not a recommendation. We never assume equipment
              folds or disassembles.
            </p>
          </Disclosure>
          <label className="workflow-confirm">
            <input
              type="checkbox"
              checked={d.confirmed === true}
              onChange={(e) => edit({ ...d, confirmed: e.target.checked })}
            />
            I confirmed the doorway width and actual transport width for this
            configuration.
          </label>
        </div>
        {r.remaining !== null ? (
          <section
            className={`doorway-width-result ${r.remaining < 0 ? "summary-attention" : "summary-positive"}`}
            aria-label="Doorway width result"
          >
            <h2 className="result-value">
              <Icon size={26} aria-hidden />
              {r.remaining < 0
                ? `${displayCm(-r.remaining)} cm too narrow`
                : r.remaining === 0
                  ? "No spare width"
                  : `${displayCm(r.remaining)} cm spare width`}
            </h2>
            <MeasurementBars
              available={d.doorwayWidth!}
              required={r.required!}
              labels={["Door width", "Required transport"]}
            />
            <p className="text-caption">
              Transport {d.transportWidth} cm + extra {d.extra ?? 0} cm
            </p>
            <p className="text-caption">
              Width check only. Confirm the full route and handling with your
              supplier.
            </p>
          </section>
        ) : (
          <p className="safety-note">
            Measured and confirmed widths are needed for a result.
          </p>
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
        <Button
          className={
            saved > 0 && !dirty ? "secondary w-full" : "workflow-primary"
          }
          type="submit"
        >
          Save doorway check
        </Button>
        {saved > 0 && !warning && (
          <p role="status" className="saved-feedback text-success">
            Doorway planning saved
          </p>
        )}
      </form>
      {(saved > 0 ||
        (!dirty && plan.doorways[id]?.confirmed) ||
        plan.optional[id]?.doorway === "na") && (
        <Link
          className={primaryActionClass + " workflow-primary mt-4"}
          href={spacePath(id, "results", "summary")}
        >
          Continue to planning results
          <ArrowRight size={18} aria-hidden />
        </Link>
      )}
      <Link className="text-action mt-3" href={contextPath("/my-plan", id)}>
        Review My Plan
      </Link>
      <Disclosure title="Other options & limitations">
        <button
          type="button"
          className="text-action"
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
        {plan.optional[id]?.doorway === "na" && (
          <p>
            Marked not applicable by you. Saving a new check clears this flag.
          </p>
        )}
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
