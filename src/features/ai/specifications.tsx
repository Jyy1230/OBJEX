"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAI } from "./use-ai";
import {
  normaliseSpecifications,
  type ReviewedSpecifications,
} from "./contracts";
import { AIPanel, Privacy, AIState, ImageInput, Lines } from "./shared";
import {
  equipmentCategories,
  type SpatialMeasurements,
  type CustomEquipment,
} from "../spatial/types";
export type AppliedSpecs = {
  name: string;
  category: CustomEquipment["category"];
  supplier: string;
  measurements: SpatialMeasurements;
  notes: string;
  transportWidth?: number;
  configuration?: "assembled" | "folded" | "disassembled" | "custom";
};
export function Specifications({
  onApply,
}: {
  onApply: (s: AppliedSpecs) => void;
}) {
  const ai = useAI("extract-specifications");
  const [text, setText] = useState(""),
    [image, setImage] = useState(""),
    [consent, setConsent] = useState(false);
  return (
    <AIPanel title="Extract specifications with AI">
      <p className="text-small text-muted">
        Paste supplier text or upload a screenshot. Only printed specifications
        can be extracted; image appearance does not establish dimensions.
      </p>
      <label className="block text-small">
        Supplier description or specification text
        <textarea
          className="field min-h-28"
          maxLength={6000}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            ai.clear();
          }}
        />
      </label>
      <ImageInput
        label="Specification screenshot (optional)"
        value={image}
        onChange={(s) => {
          setImage(s);
          ai.clear();
        }}
      />
      <Privacy checked={consent} onChange={setConsent} />
      <Button
        disabled={!consent || ai.busy || (!text.trim() && !image)}
        type="button"
        onClick={() => void ai.run({ text, image: image || undefined })}
      >
        Extract specifications
      </Button>
      <AIState busy={ai.busy} error={ai.error} available={!!ai.data} />
      {ai.data && (
        <SpecReview
          key={ai.requestKey.current}
          data={normaliseSpecifications(ai.data, image ? undefined : text)}
          onApply={onApply}
        />
      )}
    </AIPanel>
  );
}
function SpecReview({
  data,
  onApply,
}: {
  data: ReviewedSpecifications;
  onApply: (s: AppliedSpecs) => void;
}) {
  const [name, setName] = useState(data.name),
    [supplier, setSupplier] = useState(data.supplier),
    [category, setCategory] = useState<CustomEquipment["category"]>(
      equipmentCategories.includes(data.category as CustomEquipment["category"])
        ? (data.category as CustomEquipment["category"])
        : "Other",
    ),
    [width, setWidth] = useState(
      data.width.kind === "overall" ? String(data.width.cm ?? "") : "",
    ),
    [depth, setDepth] = useState(
      data.depth.kind === "overall" ? String(data.depth.cm ?? "") : "",
    ),
    [height, setHeight] = useState(
      data.height.kind === "overall" ? String(data.height.cm ?? "") : "",
    ),
    [confirmed, setConfirmed] = useState(false),
    [notice, setNotice] = useState("");
  const num = (s: string) => (s.trim() ? Number(s) : undefined);
  const valid = [width, depth].every(
    (s) => Number(s) > 0 && Number(s) <= 10000,
  );
  return (
    <div className="space-y-3 rounded-control border border-border p-3">
      <h3 className="font-semibold">Review extracted specifications</h3>
      <p className="safety-note">
        Not supplier-verified. Overall external dimensions must be checked
        against the source. Ranges, seat and package sizes are not applied as
        physical equipment dimensions.
      </p>
      <label className="block text-small">
        Extracted equipment name
        <input
          className="field"
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="block text-small">
        Extracted category
        <select
          className="field"
          value={category}
          onChange={(e) =>
            setCategory(e.target.value as CustomEquipment["category"])
          }
        >
          {equipmentCategories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="block text-small">
        Extracted supplier
        <input
          className="field"
          maxLength={200}
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
        />
      </label>
      <div className="space-y-3">
        {(["width", "depth", "height", "transportWidth"] as const).map((k) => {
          const q = data[k];
          return (
            <div className="break-words text-small" key={k}>
              <strong>{k === "transportWidth" ? "Transport width" : k}</strong>:{" "}
              {q.cm !== null ? `${q.cm} cm` : "Not established"}
              <p className="text-caption text-muted">
                Original: {q.original || "Not found"} · Type: {q.kind}
              </p>
              <p className="text-caption text-muted">
                Source: {q.evidence || "Not found"} {q.ambiguity}
              </p>
            </div>
          );
        })}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Reviewed width (cm)", width, setWidth],
          ["Reviewed depth (cm)", depth, setDepth],
          ["Reviewed height (cm)", height, setHeight],
        ].map(([label, value, set]) => (
          <label key={label as string} className="text-small">
            {label as string}
            <input
              className="field"
              type="number"
              step="any"
              min="0"
              value={value as string}
              onChange={(e) => {
                (set as (s: string) => void)(e.target.value);
                setConfirmed(false);
              }}
            />
          </label>
        ))}
      </div>
      <p className="text-small">
        Brand: {data.brand || "Not found"} · Model: {data.model || "Not found"}
      </p>
      <p className="text-small">
        Purchase: {data.purchase || "Not found"} · Rental:{" "}
        {data.rental || "Not found"}
      </p>
      <Lines title="Review notes" items={data.warnings} />
      <label className="flex min-h-11 items-start gap-3 text-small">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        I reviewed the source and confirmed these overall external width and
        depth values. This is my confirmation, not independent supplier
        verification.
      </label>
      <Button
        type="button"
        disabled={!confirmed || !valid}
        onClick={() => {
          onApply({
            name,
            category,
            supplier,
            measurements: {
              width: num(width),
              depth: num(depth),
              height: num(height),
              confirmed: true,
              source:
                "AI-extracted source, explicitly reviewed by user; not supplier-verified",
              sourceDate: new Date().toISOString().slice(0, 10),
            },
            notes: [
              `Extracted source (user review required): Brand: ${data.brand || "unknown"}; model: ${data.model || "unknown"}; purchase: ${data.purchase || "unknown"}; rental: ${data.rental || "unknown"}`,
              ...(["width", "depth", "height", "transportWidth"] as const).map(
                (k) =>
                  `${k}: ${data[k].original || "missing"}; source: ${data[k].evidence || "missing"}; ${data[k].ambiguity}`,
              ),
            ].join("\n"),
            transportWidth:
              data.transportWidth.kind === "transport"
                ? (data.transportWidth.cm ?? undefined)
                : undefined,
            configuration:
              data.configuration === "unknown" ? undefined : data.configuration,
          });
          setNotice(
            "Reviewed fields sent to the form. Review all fields and save equipment to persist.",
          );
        }}
      >
        Review & apply specifications
      </Button>
      {notice && (
        <p role="status" className="text-small text-accent">
          {notice}
        </p>
      )}
    </div>
  );
}
