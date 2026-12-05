"use client";
import { readSession, writeSession } from "./session";
import { TransportChoices } from "./planning-choices";
import { chooseTransport } from "./control-copy";
import { useSessionState } from "./active-session";
import { stable } from "../ai/contracts";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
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
  const router = useRouter();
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
  const [uncertainty, setUnsure] = useSessionState<boolean | undefined>(
    `doorway-uncertain:${id}`,
    undefined,
  );
  const unsure =
    uncertainty ??
    (q.get("resume") === "true" &&
      plan.doorways[id]?.configuration === undefined &&
      plan.doorways[id]?.confirmed === false);
  const [d, setD] = useState<DoorwayInput>({}),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [choosing, setChoosing] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      const draft =
        q.get("resume") === "true"
          ? (readPlan().doorways[id] ?? {})
          : (readSession<DoorwayInput>(`ruang:doorway-draft:v1:${id}`) ?? {});
      setD(draft);
      writeSession(`ruang:doorway-draft:v1:${id}`, draft);
      setLoaded(id);
      setError("");
    }, 0);
    return () => clearTimeout(t);
  }, [id, q]);
  const r = checkDoorway(d),
    item = resolveEquipment(plan, id),
    dirty =
      stable({ extra: 0, ...d }) !== stable({ extra: 0, ...plan.doorways[id] });
  function edit(next: DoorwayInput) {
    setD(next);
    setError("");
    try {
      writeSession(`ruang:doorway-draft:v1:${id}`, next);
    } catch {
      setError(
        "Draft could not be saved. Keep this page open until you save your check.",
      );
    }
  }
  function save(e: React.SubmitEvent) {
    e.preventDefault();
    if (unsure) {
      if (
        (d.doorwayWidth !== undefined &&
          (!Number.isFinite(d.doorwayWidth) ||
            d.doorwayWidth <= 0 ||
            d.doorwayWidth > 10000)) ||
        (d.extra !== undefined &&
          (!Number.isFinite(d.extra) || d.extra < 0 || d.extra > 10000))
      ) {
        setError(
          "Enter a valid clear opening greater than 0 and up to 10,000 cm, or leave it blank. Extra space must be from 0 to 10,000 cm.",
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
          doorways: { ...plan.doorways, [id]: chooseTransport(d, undefined) },
          optional: { ...plan.optional, [id]: optional },
        })
      )
        router.push(contextPath("/my-plan", id));
      return;
    }
    if (r.state === "Measurements required") {
      setError(
        "Enter valid widths, choose the actual transport arrangement and confirm the measurements.",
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
        <h1 className="text-h1 font-semibold">
          {id ? "Equipment not found" : "Choose equipment for a doorway check"}
        </h1>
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
                  transport arrangement.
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
                      <strong>{input.extra ?? 0} cm</strong>Extra space
                    </p>
                  </div>
                  <p className="safety-note">
                    Straight-width check only. Review the full route and
                    transport arrangement with your supplier.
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
                label="Clear doorway opening (cm)"
                displayLabel="Clear doorway opening"
                unit="cm"
                value={d.doorwayWidth}
                required={!unsure}
                onChange={(v) =>
                  edit({ ...d, doorwayWidth: number(v), confirmed: false })
                }
              />
              <p className="text-caption text-muted">
                Measure the clear opening the equipment can pass through, not
                the full door frame.
              </p>
              <TransportChoices
                value={unsure ? "unknown" : d.configuration}
                onChange={(value) => {
                  setUnsure(value === "unknown");
                  edit(
                    chooseTransport(d, value === "unknown" ? undefined : value),
                  );
                }}
              />
              {d.configuration === "disassembled" && (
                <p className="safety-note">
                  Use the width of the relevant pieces in their actual transport
                  arrangement. Confirm this with your supplier.
                </p>
              )}
              {unsure && (
                <p className="safety-note">
                  You can save this check as unfinished and continue planning.
                  Confirm the arrangement and its actual width with your
                  supplier later.
                </p>
              )}
              <Field
                disabled={unsure}
                label="Actual width during transport (cm)"
                displayLabel="Actual width during transport"
                unit="cm"
                value={d.transportWidth}
                required={!unsure}
                onChange={(v) =>
                  edit({ ...d, transportWidth: number(v), confirmed: false })
                }
              />
              <div className="doorway-extra">
                <Field
                  label="Extra space for handling (optional, cm)"
                  displayLabel="Extra space for handling (optional)"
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
                  disabled={unsure}
                  checked={d.confirmed === true}
                  onChange={(e) => edit({ ...d, confirmed: e.target.checked })}
                />
                I confirmed the doorway width and actual transport width for
                this transport arrangement.
              </label>
            </div>
            <p className="safety-note">
              Width check only. Actual transport arrangement must be confirmed.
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
            <Button className="workflow-primary" type="submit">
              {unsure ? "Save as unfinished & continue" : "Check & save"}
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
