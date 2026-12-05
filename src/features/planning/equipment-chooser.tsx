"use client";
import Link from "next/link";
import { useState } from "react";
import { usePlan } from "../spatial/use-plan";
import { selectableEquipment, resolveEquipment } from "../spatial/store";
import { assetForEquipment, contextPath } from "./assets";
import { savedPlanPath } from "../spatial/session";
import { primaryActionClass } from "@/components/ui/button";

export function EquipmentChooser({
  purpose,
  initialId = "",
  onChoose,
}: {
  purpose: "visualise" | "check";
  initialId?: string;
  onChoose?: (id: string) => void;
}) {
  const { plan, ready } = usePlan();
  const [id, setId] = useState(initialId);
  if (!ready) return <p role="status">Loading equipment…</p>;
  const items = selectableEquipment(plan),
    item = resolveEquipment(plan, id);
  const destination =
    purpose === "check"
      ? contextPath("/space-fit", id)
      : contextPath(assetForEquipment(id)?.model ? "/preview" : "/import", id);
  const href =
    purpose === "check" && plan.selected.includes(id)
      ? savedPlanPath(destination)
      : destination;
  return (
    <section
      className="panel equipment-tool-picker"
      aria-label="Choose equipment"
    >
      <label className="block text-small">
        Catalogue or saved equipment
        <select
          className="field"
          aria-label="Catalogue or saved equipment"
          value={item ? id : ""}
          onChange={(e) => {
            setId(e.target.value);
            onChoose?.(e.target.value);
          }}
        >
          <option value="">Choose equipment</option>
          <optgroup label="Saved equipment">
            {items
              .filter((i) => plan.selected.includes(i.id))
              .map((i) => (
                <option value={i.id} key={i.id}>
                  {i.name}
                </option>
              ))}
          </optgroup>
          <optgroup label="Catalogue and custom equipment">
            {items
              .filter((i) => !plan.selected.includes(i.id))
              .map((i) => (
                <option value={i.id} key={i.id}>
                  {i.name}
                </option>
              ))}
          </optgroup>
        </select>
      </label>
      {item ? (
        <Link className={primaryActionClass} href={href}>
          {purpose === "check"
            ? "Check equipment fit"
            : assetForEquipment(id)?.model
              ? "View in your room"
              : "Import a matching model"}
        </Link>
      ) : (
        <p className="text-small text-muted">Choose equipment to continue.</p>
      )}
    </section>
  );
}
