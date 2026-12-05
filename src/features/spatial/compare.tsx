"use client";
import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Box, ChevronDown } from "lucide-react";
import {
  comparisonOutcome,
  comparisonDifferences,
  spaceAssessment,
} from "./comparison-presentation";
import { usePlan } from "./use-plan";
import { allEquipment, resolveEquipment } from "./store";
import { catalogueMeasurements } from "../planning/default-measurements";
import { findEquipment, priceLabel } from "../planning/catalogue";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Disclosure } from "../planning/visual-ui";
import { Button } from "@/components/ui/button";
import { Field, number } from "./ui";
import { equipmentCategories, type SpatialMeasurements } from "./types";
import { footprint, validDimension } from "./footprint";
import { SpatialDiagram, DiagramLegend } from "./diagrams";
import { readSession, writeSession } from "./session";
import { PlanningAI } from "../ai/planning";
export function Compare() {
  const resultRef = useRef<HTMLElement>(null);
  const [picker, setPicker] = useState<number | null>(null),
    [editing, setEditing] = useState<number | null>(null);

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
    if (checked) {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      resultRef.current?.scrollIntoView({
        behavior: reduced ? "instant" : "smooth",
        block: "start",
      });
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [checked]);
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
  const outcome = comparisonOutcome(results),
    differences = comparisonDifferences(areas, results, prices);
  const rows = [
    [
      "Fit result",
      results.map((r) =>
        r ? (r.footprintFits ? "Fits" : "Does not fit") : "Measurements needed",
      ),
    ],
    [
      "Width × length",
      ms.map((m) =>
        validDimension(m.width) && validDimension(m.depth)
          ? `${m.width} × ${m.depth} cm`
          : "Not available",
      ),
    ],
    [
      "Footprint area",
      areas.map((a) =>
        a === null ? "Not available" : `${(a / 10000).toFixed(2)} m²`,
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
  ];
  return (
    <div className="planning-workflow simple-comparison clean-comparison">
      <h1 className="text-h1 font-semibold">Compare equipment</h1>
      {(!checked || !valid) && (
        <>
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
                setPicker(null);
                setEditing(null);
              }}
            >
              {equipmentCategories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <div className="compact-comparison-options">
            {ids.map((value, i) => (
              <section key={i} className={`comparison-option option-${i}`}>
                <span className="option-badge">Option {i ? "B" : "A"}</span>
                {items[i] ? (
                  <EquipmentThumbnail
                    id={value}
                    image={items[i]?.referenceImage}
                    name={items[i]?.name}
                    sizes="200px"
                    className="comparison-option-image"
                  />
                ) : (
                  <div className="comparison-option-image empty-option">
                    <Box size={42} aria-hidden />
                  </div>
                )}
                <h2>{items[i]?.name ?? "Choose equipment"}</h2>
                <p className="text-small">
                  {validDimension(ms[i].width) && validDimension(ms[i].depth)
                    ? `${ms[i].width} × ${ms[i].depth} cm`
                    : "Dimensions needed"}
                </p>
                <p className="option-price">
                  {value && findEquipment(value)?.research
                    ? priceLabel(findEquipment(value)!)
                    : "Price not available"}
                  {value && findEquipment(value)?.research && (
                    <small>Indicative price</small>
                  )}
                </p>
                <button
                  type="button"
                  className="secondary option-change"
                  aria-expanded={picker === i}
                  onClick={() => setPicker(picker === i ? null : i)}
                >
                  {value ? "Change" : "Select equipment"}
                  <ChevronDown size={16} aria-hidden />
                </button>
                {picker === i && (
                  <label className="block text-small">
                    Select Option {i ? "B" : "A"}
                    <select
                      autoFocus
                      className="field"
                      aria-label={`Option ${i ? "B" : "A"}`}
                      value={value}
                      onChange={(e) => {
                        (i ? setRight : setLeft)(e.target.value);
                        setPicker(null);
                        setEditing(null);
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
                )}
                {value && (
                  <button
                    type="button"
                    className="text-action edit-option-size"
                    aria-expanded={editing === i}
                    onClick={() => setEditing(editing === i ? null : i)}
                  >
                    {validDimension(ms[i].width) && validDimension(ms[i].depth)
                      ? "Edit dimensions"
                      : "Enter dimensions"}
                  </button>
                )}
              </section>
            ))}
          </div>
          {editing !== null && ids[editing] && (
            <section className="comparison-dimension-editor panel">
              <h2>Option {editing ? "B" : "A"} dimensions</h2>
              <div className="grid grid-cols-2 gap-3">
                {(["width", "depth"] as const).map((key) => (
                  <Field
                    key={key}
                    label={`Option ${editing ? "B" : "A"} ${key === "width" ? "width" : "length"} (cm)`}
                    displayLabel={key === "width" ? "Width" : "Length"}
                    unit="cm"
                    value={ms[editing][key]}
                    onChange={(v) => {
                      setSizes({
                        ...sizes,
                        [ids[editing]]: {
                          ...ms[editing],
                          [key]: number(v),
                          confirmed: false,
                          measurementOrigin: "user",
                        },
                      });
                      setChecked(false);
                    }}
                  />
                ))}
              </div>
              <button className="text-action" onClick={() => setEditing(null)}>
                Done
              </button>
            </section>
          )}
          <section className="comparison-room panel">
            <h2>Room size</h2>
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
          </section>
          <Button
            className="w-full"
            disabled={!valid}
            onClick={() => {
              setChecked(true);
              setEditing(null);
              setPicker(null);
            }}
          >
            Compare options
          </Button>
          {!valid && (
            <p className="text-small text-muted">
              Choose two different products and enter their sizes and your room
              size.
            </p>
          )}
          <Link
            className="text-action"
            href="/equipment/custom?new=true&returnTo=compare"
          >
            Add custom equipment
          </Link>
        </>
      )}
      {checked && valid && (
        <section
          ref={resultRef}
          tabIndex={-1}
          className="comparison-results"
          aria-label="Comparison results"
        >
          <div
            className={`comparison-outcome ${results.some((r) => r?.footprintFits) ? "fit-yes" : "fit-no"}`}
          >
            <h2>{outcome}</h2>
          </div>
          <div className="comparison-result-products">
            {items.map((item, i) => (
              <div key={ids[i]}>
                <EquipmentThumbnail
                  id={ids[i]}
                  image={item?.referenceImage}
                  name={item?.name}
                  sizes="180px"
                  className="h-20 w-full"
                />
                <span className="text-caption">Option {i ? "B" : "A"}</span>
                <h3>{item!.name}</h3>
                <strong
                  className={`fit-badge ${results[i]?.footprintFits ? "fit-yes" : "fit-no"}`}
                >
                  {results[i]?.footprintFits ? "Fits" : "Does not fit"}
                </strong>
              </div>
            ))}
          </div>
          <table className="equipment-comparison-table">
            <caption className="sr-only">
              Equipment compared in the same room
            </caption>
            <thead>
              <tr>
                <th scope="col">Measure</th>
                <th scope="col">Option A</th>
                <th scope="col">Option B</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, values]) => (
                <tr key={label as string}>
                  <th scope="row">{label}</th>
                  {(values as string[]).map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row">Space in room</th>
                {results.map((r, i) => (
                  <td key={i}>
                    {spaceAssessment(r).map((text) => (
                      <p key={text}>{text}</p>
                    ))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <section className="comparison-differences panel">
            <h2>What’s different?</h2>
            <p className="main-comparison-finding">{outcome}.</p>
            {differences.length > 0 && (
              <ul>
                {differences.map((point, i) => (
                  <li key={i}>
                    {point.before}
                    <strong>{point.value}</strong>
                    {point.after}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="comparison-layouts">
            <h2>Room layout comparison</h2>
            <p className="shared-room-size">
              Room {room.roomWidth} × {room.roomDepth} cm
            </p>
            <div className="comparison-layout-grid">
              {results.map((r, i) => (
                <article key={ids[i]}>
                  <h3>Option {i ? "B" : "A"}</h3>
                  <strong
                    className={`fit-badge ${r!.footprintFits ? "fit-yes" : "fit-no"}`}
                  >
                    {r!.footprintFits ? "Fits" : "Does not fit"}
                  </strong>
                  <SpatialDiagram
                    compact
                    minimal
                    hideLegend
                    m={ms[i]}
                    r={r!}
                    id={ids[i]}
                    scaleSpan={scaleSpan}
                  />
                  <div className="layout-space-assessment">
                    {spaceAssessment(r).map((text) => (
                      <p key={text}>{text}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <DiagramLegend overflow={results.some((r) => !r?.footprintFits)} />
          </section>
          {!results.some((r) => r?.footprintFits) && (
            <p className="text-small">
              You can save an option for later consideration. Neither fits this
              room.
            </p>
          )}
          <div className="comparison-choice-actions">
            {ids.map((x, i) => (
              <Button
                variant="secondary"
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
          <button
            className="secondary w-full"
            onClick={() => {
              setChecked(false);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
          >
            Edit comparison
          </button>
          <Disclosure title="Optional AI comparison explanation">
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
        </section>
      )}
      <Link className="secondary" href="/my-plan">
        Review My Plan
      </Link>
      {(notice || warning) && <p role="status">{notice || warning}</p>}
    </div>
  );
}
