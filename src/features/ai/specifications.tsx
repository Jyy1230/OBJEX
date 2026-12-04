"use client";
import { useSessionState } from "../spatial/active-session";
import { useSearchParams } from "next/navigation";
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
  onApply: (s: AppliedSpecs) => boolean | void;
}) {
  const equipmentId = useSearchParams().get("equipment") ?? "new";
  const ai = useAI("extract-specifications", equipmentId);
  const [text, setText] = useSessionState(
      `specifications:${equipmentId}` + ":text",
      "",
    ),
    [image, setImage] = useSessionState(
      `specifications:${equipmentId}` + ":image",
      "",
    ),
    [consent, setConsent] = useSessionState(
      `specifications:${equipmentId}` + ":consent",
      false,
    );
  return (
    <AIPanel title="Extract specifications with AI">
      <p className="text-small text-muted">
        Paste the product name and specification text, or upload a clear
        screenshot of the full table with units. Only printed specifications can
        be extracted; image appearance does not establish dimensions.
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
      <p className="text-caption text-muted">
        {!text.trim() && !image
          ? "Add supplier text or a readable screenshot first."
          : !consent
            ? "Consent is required before extraction."
            : ai.busy
              ? "Extraction is processing; duplicate submissions are disabled."
              : "Extraction will open an editable review. Physical confirmation is a separate step."}
      </p>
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
  onApply: (s: AppliedSpecs) => boolean | void;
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
    <div className="spec-review space-y-3 border border-border">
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
            <div
              className="extracted-field break-words text-small"
              data-missing={q.cm === null}
              key={k}
            >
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
        I reviewed this extraction against the supplied source. Applying it does
        not confirm physical equipment measurements or supplier verification.
      </label>
      <Button
        type="button"
        disabled={!confirmed || !valid}
        onClick={() => {
          const applied = onApply({
            name,
            category,
            supplier,
            measurements: {
              width: num(width),
              depth: num(depth),
              height: num(height),
              confirmed: false,
              reviewedSpecifications: data,
              specificationReviewedAt: new Date().toISOString(),
              source:
                "User-reviewed AI extraction; physical confirmation recorded separately; not independently verified",
              sourceDate: new Date().toISOString().slice(0, 10),
            },
            notes: [
              `Extracted source (user review required): Brand: ${data.brand || "unknown"}; model: ${data.model || "unknown"}; purchase: ${data.purchase || "unknown"}; rental: ${data.rental || "unknown"}`,
              ...(["width", "depth", "height", "transportWidth"] as const).map(
                (k) =>
                  `${k}: ${data[k].original || "missing"}; normalised: ${data[k].cm ?? "unknown"} cm; source: ${data[k].evidence || "missing"}; ${data[k].ambiguity}`,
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
            applied === false
              ? "Replacement cancelled. Your previously confirmed form values are unchanged."
              : "Reviewed values applied to the form only. Separately confirm physical width and depth with your supplier or by measuring, then save equipment.",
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
