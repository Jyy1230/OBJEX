"use client";
import Link from "next/link";
import { useState } from "react";
import { Compass, Box, Ruler } from "lucide-react";
import { usePlan } from "../spatial/use-plan";
import { allEquipment, resolveEquipment } from "../spatial/store";
import { assetForEquipment, contextPath } from "./assets";
import { savedPlanPath } from "../spatial/session";
import { primaryActionClass } from "@/components/ui/button";

export type EquipmentTool = "discover" | "visualise" | "check";
export function EquipmentToolNavigation({
  active,
  equipmentId,
}: {
  active: EquipmentTool;
  equipmentId?: string;
}) {
  return (
    <nav aria-label="Equipment tools" className="equipment-tool-navigation">
      <ul>
        {(
          [
            ["discover", "Discover", Compass],
            ["visualise", "Visualise", Box],
            ["check", "Check", Ruler],
          ] as const
        ).map(([tool, label, Icon]) => (
          <li key={tool}>
            <Link
              href={`/equipment?tool=${tool}${equipmentId ? `&equipment=${encodeURIComponent(equipmentId)}` : ""}`}
              aria-current={active === tool ? "page" : undefined}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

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
  const items = allEquipment(plan),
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
