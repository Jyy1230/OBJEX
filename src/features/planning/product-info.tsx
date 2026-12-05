import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { findEquipment, priceLabel } from "./catalogue";
import { assetForEquipment } from "./assets";
import { catalogueCalibrations } from "./calibration";
export function ProductInfo({
  id,
  compact = false,
  supplierAction = true,
}: {
  id: string;
  compact?: boolean;
  supplierAction?: boolean;
}) {
  const item = findEquipment(id),
    r = item?.research;
  if (!item) return null;
  if (!r)
    return (
      <p className="text-caption text-muted">
        Legacy example planning item · Not reassigned to a supplier product.{" "}
        <Link
          className="text-action"
          href={`/equipment?category=${encodeURIComponent(item.category)}`}
        >
          Choose a researched replacement
        </Link>{" "}
        Add it separately; this saved item remains until you explicitly remove
        it.
      </p>
    );
  const model = assetForEquipment(id)?.model,
    c = catalogueCalibrations[id];
  return (
    <div className="product-info space-y-2">
      <p className="supplier-name">{r.supplier}</p>
      <p className="supplier-price">{priceLabel(item)}</p>
      <p className="text-caption text-muted">
        Indicative research price · 4 December 2026 · Confirm current quotation.
      </p>
      {!compact && (
        <>
          <p className="text-small">
            Supplier-listed footprint:{" "}
            {r.dimensions.width !== undefined &&
            r.dimensions.depth !== undefined
              ? `${r.dimensions.width} × ${r.dimensions.depth} cm`
              : "not confirmed"}
            {r.provisional ? " · provisional" : ""}
            {r.dimensions.height !== undefined
              ? ` · Height ${r.dimensions.height} cm`
              : ""}
          </p>
          {r.adjustableHeight && (
            <p className="text-caption">
              {r.adjustableHeight.label}: {r.adjustableHeight.min}–
              {r.adjustableHeight.max} cm.
            </p>
          )}
          {r.heightNote && (
            <p className="text-caption text-warning">{r.heightNote}</p>
          )}
          <p className="text-small">
            Maximum listed load: {r.maxLoadKg} kg · Weight: {r.weight}
          </p>
          <ul className="list-disc pl-5 text-small">
            {r.features.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {r.folded && <p className="text-caption">Folded: {r.folded}</p>}
          {r.packaging && <p className="text-caption">{r.packaging}</p>}
          {r.notes.map((x) => (
            <p className="text-caption text-muted" key={x}>
              {x}
            </p>
          ))}
          <p className="text-caption">
            {model
              ? "Hi3D-generated model"
              : (item.modelNotice ?? "3D model coming soon")}
            {c
              ? ` · ${c.statusLabel ?? (c.status === "matched" ? "Model dimensions matched" : "Approximate model preview · dimensions require confirmation")} · Fixed-scale preview`
              : ""}
          </p>
        </>
      )}
      {supplierAction && <SupplierLink id={id} />}
    </div>
  );
}
/** One external supplier action for details, comparison and AI discovery. */
export function SupplierLink({ id }: { id: string }) {
  const item = findEquipment(id);
  if (!item?.research) return null;
  return (
    <a
      className="secondary supplier-link"
      href={item.research.source}
      target="_blank"
      rel="noopener noreferrer"
    >
      View supplier <span className="sr-only">for {item.name}</span>
      <ArrowUpRight size={18} aria-hidden="true" />
    </a>
  );
}
