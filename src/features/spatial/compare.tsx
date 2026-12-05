"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { usePlan } from "./use-plan";
import { allEquipment, resolveEquipment } from "./store";
import { catalogueMeasurements } from "../planning/default-measurements";
import { findEquipment, priceLabel } from "../planning/catalogue";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Disclosure } from "../planning/visual-ui";
import { Button } from "@/components/ui/button";
import { Field, number } from "./ui";
import { equipmentCategories, type SpatialMeasurements } from "./types";
import { footprint, spaceSentence, validDimension } from "./footprint";
import { SpatialDiagram } from "./diagrams";
import { readSession, writeSession } from "./session";
import { PlanningAI } from "../ai/planning";
export function Compare() {
  const { plan, ready, update, warning } = usePlan(),
    q = useSearchParams(),
    id = q.get("equipment") ?? "";
  const [category, setCategory] = useState("Hospital Beds"),
    [left, setLeft] = useState(""),
    [right, setRight] = useState(""),
    [room, setRoom] = useState<SpatialMeasurements>({}),
    [sizes, setSizes] = useState<Record<string, SpatialMeasurements>>({}),
    [loaded, setLoaded] = useState(false),
    [checked, setChecked] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const item = resolveEquipment(plan, id),
        draft = readSession<{
          category: string;
          left: string;
          right: string;
          room: SpatialMeasurements;
          sizes: Record<string, SpatialMeasurements>;
        }>("ruang:comparison-simple:" + id);
      const cat = draft?.category ?? item?.category ?? "Hospital Beds",
        opts = allEquipment(plan).filter((x) => x.category === cat);
      setCategory(cat);
      setLeft(
        draft?.left ??
          (opts.some((x) => x.id === id) ? id : (opts[0]?.id ?? "")),
      );
      setRight(draft?.right ?? "");
      const active = readSession<SpatialMeasurements>(
        `ruang:fit-draft:v1:${id}`,
      );
      setRoom(
        draft?.room ??
          active ??
          (q.get("resume") === "true"
            ? (plan.scenario ?? plan.measurements[id] ?? {})
            : {}),
      );
      setSizes(draft?.sizes ?? {});
      setLoaded(true);
    }, 0);
    return () => clearTimeout(t);
  }, [ready, id, plan, q]);
  useEffect(() => {
    if (loaded)
      writeSession("ruang:comparison-simple:" + id, {
        category,
        left,
        right,
        room,
        sizes,
      });
  }, [loaded, id, category, left, right, room, sizes]);
  if (!ready || !loaded) return <p role="status">Loading comparison…</p>;
  const options = allEquipment(plan).filter((x) => x.category === category);
  const ids = [left, right],
    items = ids.map((x) => resolveEquipment(plan, x));
  const ms = ids.map((x) => ({
    ...catalogueMeasurements(x, plan.measurements[x]),
    ...sizes[x],
    roomWidth: room.roomWidth,
    roomDepth: room.roomDepth,
  }));
  const results = ms.map((m) => footprint(m));
  const valid =
    left &&
    right &&
    left !== right &&
    items.every((x) => x?.category === category) &&
    results.every(Boolean);
  const scaleSpan = Math.max(
    room.roomWidth ?? 0,
    room.roomDepth ?? 0,
    ...ms.flatMap((m) => [m.width ?? 0, m.depth ?? 0]),
  );
  const areas = ms.map((m) =>
    validDimension(m.width) && validDimension(m.depth)
      ? m.width * m.depth
      : null,
  );
  const prices = ids.map((x) => findEquipment(x)?.research?.price);
  const rows: [string, (string | number)[]][] = [
    [
      "Fit status",
      results.map((r) =>
        r ? (r.footprintFits ? "Fits" : "Does not fit") : "Measurements needed",
      ),
    ],
    ["Width", ms.map((m) => (m.width ? m.width + " cm" : "Not available"))],
    ["Length", ms.map((m) => (m.depth ? m.depth + " cm" : "Not available"))],
    ["Height", ms.map((m) => (m.height ? m.height + " cm" : "Not available"))],
    [
      "Footprint area",
      areas.map((a) =>
        a === null ? "Not available" : Number((a / 10000).toFixed(4)) + " m²",
      ),
    ],
    [
      "Indicative price",
      ids.map((x) =>
        findEquipment(x)?.research
          ? priceLabel(findEquipment(x)!)
          : "Not available",
      ),
    ],
    ["Supplier", items.map((x) => x?.supplier ?? "Not available")],
    [
      "Remaining width",
      results.map((r) =>
        r ? Math.max(0, r.unusedWidth) + " cm" : "Not available",
      ),
    ],
    [
      "Remaining length",
      results.map((r) =>
        r ? Math.max(0, r.unusedDepth) + " cm" : "Not available",
      ),
    ],
    [
      "More width needed",
      results.map((r) =>
        r ? Math.max(0, -r.unusedWidth) + " cm" : "Not available",
      ),
    ],
    [
      "More length needed",
      results.map((r) =>
        r ? Math.max(0, -r.unusedDepth) + " cm" : "Not available",
      ),
    ],
  ];
  return (
    <div className="planning-workflow simple-comparison">
      <h1 className="text-h1 font-semibold">Compare equipment</h1>
      <p>Two options. The same room.</p>
      <label className="block text-small">
        Equipment category
        <select
          className="field"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setLeft("");
            setRight("");
            setChecked(false);
          }}
        >
          {equipmentCategories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="comparison-selectors">
        {ids.map((value, i) => (
          <section key={i}>
            <strong>Option {i ? "B" : "A"}</strong>
            {items[i] && (
              <EquipmentThumbnail
                id={value}
                image={items[i]?.referenceImage}
                name={items[i]?.name ?? ""}
                className="h-20 w-full"
              />
            )}
            {items[i] && (
              <p className="comparison-product-name">{items[i]!.name}</p>
            )}
            <label className="text-small">
              {value ? "Change" : "Select equipment"}
              <select
                className="field"
                aria-label={`Option ${i ? "B" : "A"}`}
                value={value}
                onChange={(e) => {
                  (i ? setRight : setLeft)(e.target.value);
                  setChecked(false);
                }}
              >
                <option value="">Choose equipment</option>
                {options
                  .filter((x) => x.id !== ids[1 - i])
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            {items[i] && (
              <Disclosure title="Dimensions & source">
                <Field
                  label={`Option ${i ? "B" : "A"} width (cm)`}
                  value={ms[i].width}
                  onChange={(v) => {
                    setSizes({
                      ...sizes,
                      [value]: {
                        ...ms[i],
                        width: number(v),
                        confirmed: false,
                        measurementOrigin: "user",
                      },
                    });
                    setChecked(false);
                  }}
                />
                <Field
                  label={`Option ${i ? "B" : "A"} length (cm)`}
                  value={ms[i].depth}
                  onChange={(v) => {
                    setSizes({
                      ...sizes,
                      [value]: {
                        ...ms[i],
                        depth: number(v),
                        confirmed: false,
                        measurementOrigin: "user",
                      },
                    });
                    setChecked(false);
                  }}
                />
                <p className="text-caption text-muted">
                  {ms[i].source ??
                    "User-entered dimensions; source not supplied"}
                </p>
                <Link
                  className="text-action"
                  href={
                    items[i]?.custom
                      ? `/equipment/custom?equipment=${value}`
                      : `/equipment/${value}`
                  }
                >
                  Product details & supplier
                </Link>
              </Disclosure>
            )}
          </section>
        ))}
      </div>
      <section className="comparison-room panel">
        <h2>
          Same room: {room.roomWidth ?? "—"} × {room.roomDepth ?? "—"} cm
        </h2>
        <details open={!room.roomWidth || !room.roomDepth}>
          <summary>Edit room size</summary>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Comparison room width (cm)"
              displayLabel="Width"
              unit="cm"
              value={room.roomWidth}
              onChange={(v) => {
                setRoom({ ...room, roomWidth: number(v) });
                setChecked(false);
              }}
            />
            <Field
              label="Comparison room length (cm)"
              displayLabel="Length"
              unit="cm"
              value={room.roomDepth}
              onChange={(v) => {
                setRoom({ ...room, roomDepth: number(v) });
                setChecked(false);
              }}
            />
          </div>
        </details>
      </section>
      <Button
        className="w-full"
        disabled={!valid}
        onClick={() => setChecked(true)}
      >
        Compare options
      </Button>
      {!valid && (
        <p className="text-small">
          Choose two different products in one category and enter valid
          equipment and room measurements.
        </p>
      )}
      {checked && valid && (
        <>
          <table className="equipment-comparison-table">
            <caption>
              Based on the displayed measurements; both positions checked
              automatically.
            </caption>
            <thead>
              <tr>
                <th scope="col">Measure</th>
                {items.map((x, i) => (
                  <th scope="col" key={i}>
                    <span>Option {i ? "B" : "A"}</span>
                    <br />
                    {x!.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, values]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {values.map((v, i) => (
                    <td key={i}>
                      {label === "Fit status" ? (
                        <strong
                          className={`fit-badge ${results[i]?.footprintFits ? "fit-yes" : "fit-no"}`}
                        >
                          {v}
                        </strong>
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <section className="comparison-summary panel">
            <h2>What’s different?</h2>
            <p>
              {results[0]!.footprintFits === results[1]!.footprintFits
                ? results[0]!.footprintFits
                  ? "Both options fit your room."
                  : "Neither option fits your room."
                : `Option ${results[0]!.footprintFits ? "A" : "B"} fits your room; the other does not.`}
            </p>
            {areas.every((a) => a !== null) && areas[0] !== areas[1] && (
              <p>
                Option {areas[0]! < areas[1]! ? "A" : "B"} occupies
                approximately{" "}
                {Number(
                  (
                    100 *
                    (1 -
                      Math.min(...(areas as number[])) /
                        Math.max(...(areas as number[])))
                  ).toFixed(1),
                )}
                % less floor area.
              </p>
            )}
            {typeof prices[0]?.amount === "number" &&
              typeof prices[1]?.amount === "number" &&
              prices[0].kind === prices[1].kind &&
              prices[0].amount === prices[1].amount && (
                <p>
                  Both have the same indicative{" "}
                  {prices[0].kind === "monthly-rental"
                    ? "monthly rental"
                    : "purchase"}{" "}
                  price.
                </p>
              )}
            <p className="text-small">
              Smaller or cheaper does not establish clinical suitability. Prices
              need a current supplier quotation.
            </p>
          </section>
          {results.map((r, i) => (
            <details className="comparison-diagram" key={ids[i]}>
              <summary>Option {i ? "B" : "A"} room layout</summary>
              <SpatialDiagram
                compact
                m={ms[i]}
                r={r!}
                id={ids[i]}
                scaleSpan={scaleSpan}
              />
              <p>{spaceSentence(r!)}</p>
            </details>
          ))}
          <div className="result-actions">
            {ids.map((x, i) => (
              <Button
                className={i ? "secondary" : ""}
                key={x}
                onClick={() => {
                  if (
                    update({
                      ...plan,
                      preferred: x,
                      selected: plan.selected.includes(x)
                        ? plan.selected
                        : [...plan.selected, x],
                      scenario: {
                        ...plan.scenario,
                        roomWidth: room.roomWidth,
                        roomDepth: room.roomDepth,
                      },
                    })
                  )
                    setNotice(
                      `Option ${i ? "B" : "A"} saved as preferred. Individual space checks are unchanged.`,
                    );
                }}
              >
                Choose Option {i ? "B" : "A"}
              </Button>
            ))}
          </div>
          <Disclosure title="Optional AI comparison insights">
            <PlanningAI
              plan={{
                ...plan,
                measurements: {
                  ...plan.measurements,
                  [left]: ms[0],
                  [right]: ms[1],
                },
              }}
              id={left}
              comparisonIds={ids}
              m={ms[0]}
            />
          </Disclosure>
        </>
      )}
      <Link
        className="text-action"
        href={`/equipment/custom?new=true&returnTo=compare`}
      >
        Add custom equipment
      </Link>
      <Link className="secondary" href="/my-plan">
        Review My Plan
      </Link>
      {(notice || warning) && <p role="status">{notice || warning}</p>}
    </div>
  );
}
