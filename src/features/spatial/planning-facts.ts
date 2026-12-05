import { sideText } from "./control-copy";
import { spacePath } from "./workflow";
import type { Plan, SpatialMeasurements } from "./types";
import { sides } from "./types";
import { safePlanning, checkDoorway, compareSpatial } from "./engine";
import { resolveEquipment } from "./store";
import { readiness } from "./readiness";
import { contextPath } from "../planning/assets";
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
const positive = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 && v <= 10000;
export const configurationNames = {
  assembled: "Fully assembled",
  folded: "Folded",
  disassembled: "Disassembled",
  custom: "Custom transportation configuration",
} as const;
/** Read-only, engine-owned facts. No inference from an AI response or mesh. */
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
      const equipment = resolveEquipment(plan, id)!;
      const saved = plan.measurements[id] ?? {};
      const m = options.comparisonIds
        ? {
            ...saved,
            roomWidth: options.m?.roomWidth ?? plan.scenario?.roomWidth,
            roomDepth: options.m?.roomDepth ?? plan.scenario?.roomDepth,
            mode: options.m?.mode ?? plan.scenario?.mode,
            orientation: options.m?.orientation ?? plan.scenario?.orientation,
            allowances: options.m?.allowances ?? plan.scenario?.allowances,
            allowancesConfirmed:
              options.m?.allowancesConfirmed ??
              plan.scenario?.allowancesConfirmed,
          }
        : (options.m ?? saved);
      const rawDoor = plan.doorways[id],
        naDoor = plan.optional[id]?.doorway === "na";
      const shared = options.m ?? plan.scenario;
      const d =
        options.comparisonIds &&
        rawDoor &&
        shared?.comparisonDoorwayWidth !== undefined
          ? {
              ...rawDoor,
              doorwayWidth: shared.comparisonDoorwayWidth,
              extra: shared.comparisonDoorwayExtra ?? 0,
            }
          : rawDoor;
      const s = safePlanning(m),
        door = naDoor ? checkDoorway(undefined) : checkDoorway(d);
      const fields: Record<string, RecordedField> = {};
      const dimension = (
        key: string,
        label: string,
        v: unknown,
        required: boolean,
        confirmed?: boolean,
      ) => {
        fields[key] = {
          label,
          required,
          state:
            v === undefined || v === null
              ? required
                ? "missing"
                : "unknown"
              : !positive(v)
                ? "invalid"
                : confirmed === false
                  ? "unconfirmed"
                  : confirmed === true
                    ? "confirmed"
                    : "recorded",
          ...(positive(v) ? { value: v } : {}),
        };
      };
      dimension(
        "width",
        "Physical equipment width",
        m.width,
        true,
        m.confirmed === true,
      );
      dimension(
        "depth",
        "Physical equipment depth",
        m.depth,
        true,
        m.confirmed === true,
      );
      dimension("height", "Physical equipment height", m.height, false);
      dimension("roomWidth", "Available floor width", m.roomWidth, true);
      dimension("roomDepth", "Available floor depth", m.roomDepth, true);
      const allowanceNA =
        m.mode !== "advanced" || plan.optional[id]?.allowances === "na";
      for (const side of sides) {
        const a = m.allowances?.[side]?.value;
        fields[side + "Allowance"] = {
          label: `${sideText(side)} extra space`,
          required: !allowanceNA,
          state: allowanceNA
            ? "not-applicable"
            : a === undefined
              ? "missing"
              : typeof a !== "number" ||
                  !Number.isFinite(a) ||
                  a < 0 ||
                  a > 10000
                ? "invalid"
                : m.allowancesConfirmed
                  ? "confirmed"
                  : "unconfirmed",
          ...(!allowanceNA &&
          typeof a === "number" &&
          Number.isFinite(a) &&
          a >= 0
            ? { value: a }
            : {}),
        };
      }
      dimension(
        "doorwayWidth",
        "Clear doorway opening",
        d?.doorwayWidth,
        !naDoor,
        d?.confirmed === true,
      );
      dimension(
        "transportWidth",
        "Actual transport width",
        d?.transportWidth,
        !naDoor,
        d?.confirmed === true,
      );
      const config = d?.configuration && configurationNames[d.configuration];
      fields.transportConfiguration = {
        label: "Transportation configuration",
        required: !naDoor,
        state: naDoor
          ? "not-applicable"
          : !d?.configuration
            ? "missing"
            : !config
              ? "invalid"
              : d.confirmed
                ? "confirmed"
                : "unconfirmed",
        ...(config ? { value: config } : {}),
      };
      if (naDoor) {
        fields.doorwayWidth.state = "not-applicable";
        fields.transportWidth.state = "not-applicable";
      }
      const ready = readiness(plan, id);
      for (const step of ready.steps.filter((x) => x.kind === "manual"))
        fields[step.id] = {
          label: step.label,
          required: true,
          state: step.state === "complete" ? "completed" : "unconfirmed",
        };
      const issues: PlanningIssue[] = [];
      const add = (
        key: string,
        text: string,
        path: string,
        label: string,
        kind: PlanningIssue["kind"] = "attention",
      ) =>
        issues.push({
          id: id + ":" + key,
          equipmentId: id,
          text: `${equipment.name}: ${text}`,
          action: {
            label,
            href:
              path === "/space-fit"
                ? spacePath(
                    id,
                    key === "physical"
                      ? "equipment"
                      : key === "floor"
                        ? "room"
                        : "access",
                  ) + "#space-measurements"
                : contextPath(path, id) +
                  (path === "/doorway"
                    ? "#doorway-measurements"
                    : path === "/my-plan"
                      ? `#preparation-${id}`
                      : ""),
          },
          kind,
        });
      if (!positive(m.width) || !positive(m.depth) || m.confirmed !== true)
        add(
          "physical",
          "confirm the physical equipment width and depth.",
          "/space-fit",
          "Confirm dimensions",
          "missing",
        );
      if (!positive(m.roomWidth) || !positive(m.roomDepth))
        add(
          "floor",
          "measure the available floor width and depth.",
          "/space-fit",
          "Measure room space",
          "missing",
        );
      if (s && !s.footprintFits)
        add(
          "footprint",
          "the calculated footprint does not fit this floor rectangle.",
          "/space-fit",
          "Review orientation",
        );
      if (!allowanceNA && (!s || !s.reviewed))
        add(
          "allowances",
          "enter and review your chosen extra space on all four sides.",
          "/space-fit",
          "Review selected extra space",
          "missing",
        );
      else if (s && !allowanceNA && s.allowanceFits === false)
        add(
          "allowanceFit",
          "the selected extra space does not fit.",
          "/space-fit",
          "Review extra space around equipment",
        );
      if (!naDoor && door.remaining !== null) {
        if (door.remaining < 0)
          add(
            "doorway",
            `the confirmed transport width and extra space for handling exceed the doorway by ${Number((-door.remaining).toFixed(2))} cm.`,
            "/doorway",
            "Review doorway",
          );
        else if (door.remaining === 0)
          add(
            "doorway",
            "the doorway check leaves no spare width.",
            "/doorway",
            "Review transport width",
          );
      } else if (!naDoor)
        add(
          "doorMeasurements",
          "the doorway check needs actual measurements and confirmation.",
          "/doorway",
          "Check doorway",
          "missing",
        );
      for (const step of ready.steps.filter(
        (x) => x.kind === "manual" && x.state === "pending",
      ))
        add(
          step.id,
          step.action.toLowerCase() + ".",
          "/my-plan",
          "Review preparation",
          "preparation",
        );
      const missing = Object.entries(fields)
        .filter(
          ([, f]) =>
            f.required &&
            ["missing", "unknown", "invalid", "unconfirmed"].includes(f.state),
        )
        .map(([key, f]) => ({ key, label: f.label, state: f.state }));
      return {
        id,
        name: equipment.name,
        category: equipment.category,
        fields,
        space: s
          ? {
              orientation: s.orientation,
              width: s.width,
              depth: s.depth,
              roomWidth: m.roomWidth,
              roomDepth: m.roomDepth,
              footprintFits: s.footprintFits,
              allowancesRequested: s.advanced,
              allowancesReviewed: s.reviewed,
              allowanceFits: s.allowanceFits,
              requiredWidth: s.requiredWidth,
              requiredDepth: s.requiredDepth,
              unusedWidth: s.unusedWidth,
              unusedDepth: s.unusedDepth,
              original: {
                width: s.original.width,
                depth: s.original.depth,
                requiredWidth: s.original.requiredWidth,
                requiredDepth: s.original.requiredDepth,
                footprintFits: s.original.footprintFits,
                allowanceFits: s.original.allowanceFits,
              },
              rotated: {
                width: s.rotated.width,
                depth: s.rotated.depth,
                requiredWidth: s.rotated.requiredWidth,
                requiredDepth: s.rotated.requiredDepth,
                footprintFits: s.rotated.footprintFits,
                allowanceFits: s.rotated.allowanceFits,
              },
            }
          : null,
        doorway: {
          state: naDoor ? "Not applicable by user" : door.state,
          opening: d?.doorwayWidth,
          transportWidth: d?.transportWidth,
          configuration: config ?? null,
          confirmed: d?.confirmed === true,
          required: door.required,
          remaining: door.remaining,
          shortfall:
            door.remaining !== null ? Math.max(0, -door.remaining) : null,
        },
        missing,
        issues,
      };
    });
  const comparison = options.comparisonIds
    ? compareSpatial(
        entries.map((e) => ({
          id: e.id,
          category: e.category,
          measurements: plan.measurements[e.id] ?? {},
          doorway:
            plan.optional[e.id]?.doorway === "na"
              ? undefined
              : plan.doorways[e.id],
        })),
        options.m ?? plan.scenario ?? {},
      )
    : null;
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
    comparison: comparison
      ? {
          sameCategory: comparison.sameCategory,
          definitive: comparison.definitive,
          preferred: comparison.preferred,
          explanation: comparison.explanation,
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
