import type { Plan, SpatialMeasurements } from "./types";
import {
  orientationPreview,
  checkedFootprint,
  footprint,
  fitStatus,
  validDimension,
  basis,
} from "./footprint";
import { resolveEquipment } from "./store";
import { spacePath } from "./workflow";
export type FieldState =
  | "missing"
  | "unknown"
  | "invalid"
  | "unconfirmed"
  | "confirmed"
  | "completed"
  | "recorded"
  | "not-applicable";
export type RecordedField = {
  label: string;
  state: FieldState;
  value?: string | number;
  required: boolean;
};
export type PlanningIssue = {
  id: string;
  equipmentId: string;
  text: string;
  action: { label: string; href: string };
  kind: "attention" | "missing" | "preparation";
};
export const configurationNames = {
  assembled: "Fully assembled",
  folded: "Folded",
  disassembled: "Disassembled",
  custom: "Custom transportation configuration",
} as const;
export function planningFacts(
  plan: Plan,
  options: {
    id?: string;
    m?: SpatialMeasurements;
    comparisonIds?: string[];
  } = {},
) {
  const ids =
    options.comparisonIds ?? (options.id ? [options.id] : plan.selected);
  const entries = [...new Set(ids)]
    .filter((id) => resolveEquipment(plan, id))
    .map((id) => {
      const equipment = resolveEquipment(plan, id)!,
        saved = plan.measurements[id] ?? {};
      const m = options.comparisonIds
        ? {
            ...saved,
            roomWidth: options.m?.roomWidth ?? plan.scenario?.roomWidth,
            roomDepth: options.m?.roomDepth ?? plan.scenario?.roomDepth,
          }
        : (options.m ?? saved);
      const r =
        options.m?.previewOrientation && !options.comparisonIds
          ? orientationPreview({
              ...m,
              orientation: options.m.previewOrientation,
            })
          : options.m || options.comparisonIds
            ? footprint(m)
            : checkedFootprint(m);
      const fields: Record<string, RecordedField> = {};
      for (const [key, label] of [
        ["width", "Equipment width"],
        ["depth", "Equipment length"],
        ["roomWidth", "Room width"],
        ["roomDepth", "Room length"],
      ] as const) {
        const n = m[key];
        fields[key] = {
          label,
          required: true,
          state:
            n === undefined
              ? "missing"
              : validDimension(n)
                ? "recorded"
                : "invalid",
          ...(validDimension(n) ? { value: n } : {}),
        };
      }
      fields.source = {
        label: "Measurement basis",
        state: "recorded",
        value: basis(m),
        required: false,
      };
      const missing = Object.entries(fields)
        .filter(
          ([, f]) => f.required && ["missing", "invalid"].includes(f.state),
        )
        .map(([key, f]) => ({ key, label: f.label, state: f.state }));
      const issues: PlanningIssue[] = missing.map((f) => ({
        id: id + ":" + f.key,
        equipmentId: id,
        text: equipment.name + ": Enter " + f.label.toLowerCase() + ".",
        action: {
          label: f.label.startsWith("Room")
            ? "Measure room space"
            : "Enter equipment measurements",
          href:
            spacePath(id, f.key.startsWith("room") ? "room" : "equipment") +
            "&resume=true",
        },
        kind: "missing",
      }));
      if (!missing.length && !r)
        issues.push({
          id: id + ":recheck",
          equipmentId: id,
          text:
            equipment.name +
            ": Run a new footprint-only check using the displayed measurements.",
          action: {
            label: "Check if it fits",
            href: spacePath(id, "room") + "&resume=true",
          },
          kind: "attention",
        });
      if (r && !r.footprintFits)
        issues.push({
          id: id + ":fit",
          equipmentId: id,
          text: equipment.name + ": The footprint does not fit this room.",
          action: {
            label: "Compare alternative equipment",
            href: "/compare?equipment=" + encodeURIComponent(id),
          },
          kind: "attention",
        });
      return {
        id,
        name: equipment.name,
        category: equipment.category,
        fields,
        source: m.source,
        measurementBasis: basis(m),
        status: r ? (r.footprintFits ? "Fits" : "Does not fit") : fitStatus(m),
        space: r
          ? {
              ...r,
              roomWidth: m.roomWidth,
              roomDepth: m.roomDepth,
              allowancesRequested: false,
              allowancesReviewed: true,
            }
          : null,
        // Compatibility shape only: historical transport facts are deliberately outside AI/MVP scope.
        doorway: {
          state: "Outside current planning scope",
          opening: undefined as number | undefined,
          transportWidth: undefined as number | undefined,
          configuration: null as string | null,
          confirmed: false,
          required: null as number | null,
          remaining: null as number | null,
          shortfall: null as number | null,
        },
        missing,
        issues,
      };
    });
  const comparable = Boolean(
    options.comparisonIds &&
    entries.length === 2 &&
    entries[0].category === entries[1].category &&
    entries.every((e) => e.space),
  );
  return {
    entries,
    issues: entries.flatMap((e) => e.issues),
    missing: entries.flatMap((e) =>
      e.missing.map((f) => ({
        equipmentId: e.id,
        equipmentName: e.name,
        ...f,
      })),
    ),
    comparison: options.comparisonIds
      ? {
          sameCategory:
            entries.length === 2 && entries[0].category === entries[1].category,
          definitive: comparable,
          preferred:
            comparable &&
            entries.filter((e) => e.space?.footprintFits).length === 1
              ? entries.find((e) => e.space?.footprintFits)!.id
              : null,
          explanation:
            "Rectangular footprints compared against the same room; suitability requires supplier or care-team advice.",
        }
      : null,
  };
}
export type PlanningFacts = ReturnType<typeof planningFacts>;
export function missingInformation(facts: PlanningFacts) {
  return facts.missing.map(
    (f) => `${f.equipmentName}: ${f.label} — ${f.state}.`,
  );
}
