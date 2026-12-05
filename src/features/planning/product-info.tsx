import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { findEquipment, priceLabel } from "./catalogue";
export function ProductInfo({
  id,
  compact = false,
  supplierAction = true,
  specificationsOnly = false,
}: {
  id: string;
  compact?: boolean;
  supplierAction?: boolean;
  specificationsOnly?: boolean;
}) {
  const item = findEquipment(id),
    r = item?.research;
  if (!item) return null;
  if (!r)
    return (
      <p className="text-small text-muted">
        Example equipment · Unconfirmed.{" "}
        <Link
          className="text-action"
          href={`/equipment?category=${encodeURIComponent(item.category)}`}
        >
          Find supplier equipment
        </Link>
      </p>
    );
  const weight = r.weight
    .replace(/^(\d+) or (\d+) kg.*unconfirmed$/i, "$1–$2 kg · Unconfirmed")
    .replace(
      /^(\d+(?:\.\d+)? kg) shown.*requires confirmation$/i,
      "$1 · Unconfirmed",
    );
  const rows = [
    ...(!specificationsOnly
      ? [
          [
            "Width",
            r.dimensions.width !== undefined
              ? `${r.dimensions.width} cm`
              : "Not available",
          ],
          [
            "Length",
            r.dimensions.depth !== undefined
              ? `${r.dimensions.depth} cm`
              : "Not available",
          ],
          [
            "Height",
            r.dimensions.height !== undefined
              ? `${r.dimensions.height} cm`
              : "Not available",
          ],
        ]
      : []),
    ...(r.maxLoadKg !== undefined
      ? [["Maximum listed load", `${r.maxLoadKg} kg`]]
      : []),
    ...(weight !== "Not listed" ? [["Weight", weight]] : []),
  ];
  return (
    <div className="product-info space-y-3">
      {!specificationsOnly && (
        <>
          <p className="supplier-name">{r.supplier}</p>
          <p className="supplier-price">
            {compact ? "Est. " : ""}
            {priceLabel(item)}
          </p>
          {!compact && (
            <p className="text-caption text-muted">Indicative price</p>
          )}
        </>
      )}
      {!compact && (
        <>
          <dl className="specification-rows">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            {r.adjustableHeight && (
              <div>
                <dt>
                  {r.adjustableHeight.label
                    .replace(/^Listed /i, "")
                    .replace(/\s*\(.*\)/, "")}
                </dt>
                <dd>
                  {r.adjustableHeight.min}–{r.adjustableHeight.max} cm
                  {r.adjustableHeight.label.includes("confirmation")
                    ? " · Unconfirmed"
                    : ""}
                </dd>
              </div>
            )}
          </dl>
          {r.heightNote && (
            <p className="text-caption text-muted">{r.heightNote}</p>
          )}
          {r.heightRange && (
            <p className="text-small">
              {r.heightRange.label}: {r.heightRange.min}–{r.heightRange.max} cm
            </p>
          )}
          {r.configurations && (
            <dl className="specification-rows">
              {r.configurations.map((c) => (
                <div key={c.name}>
                  <dt>{c.name}</dt>
                  <dd>
                    {c.dimensions.width} × {c.dimensions.depth} ×{" "}
                    {c.dimensions.height ?? "—"} cm
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {r.provisional && (
            <p className="text-caption text-muted">
              Supplier-listed dimensions · Unconfirmed
            </p>
          )}
          <ul className="specification-features">
            {r.features.map((x) => (
              <li key={x}>
                {x.replace(
                  /; configuration and folded dimensions require confirmation$/,
                  " · Unconfirmed",
                )}
              </li>
            ))}
          </ul>
          {r.notes.length > 0 && (
            <ul className="specification-features">
              {r.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </>
      )}
      {supplierAction && <SupplierLink id={id} />}
    </div>
  );
}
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
      View supplier<span className="sr-only"> for {item.name}</span>
      <ArrowUpRight size={18} aria-hidden />
    </a>
  );
}

export { modelHeightContext } from "./viewer-presentation";
