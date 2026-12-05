import type { Plan } from "./types";
import { checkedFootprint, fitStatus, validDimension } from "./footprint";
import { checkDoorway } from "./engine";
import { resolveEquipment } from "./store";
export const legacyChecks = [
  "Confirm external equipment dimensions with supplier",
  "Confirm doorway, turning and transfer access; assembly and delivery route",
  "Confirm equipment suitability with the care team",
  "Confirm rental or purchase terms and delivery",
];
export type PlanningStep = {
  id: string;
  label: string;
  state: "complete" | "pending" | "na";
  kind: "automatic" | "manual" | "optional";
  action: string;
};
export function readiness(plan: Plan, id: string) {
  const m = plan.measurements[id],
    space = checkedFootprint(m),
    status = fitStatus(m);
  const steps: PlanningStep[] = [
    {
      id: "dimensions",
      label: "Equipment size entered",
      state:
        validDimension(m?.width) && validDimension(m?.depth)
          ? "complete"
          : "pending",
      kind: "automatic",
      action: "Enter equipment measurements",
    },
    {
      id: "floor",
      label: "Room size entered",
      state:
        validDimension(m?.roomWidth) && validDimension(m?.roomDepth)
          ? "complete"
          : "pending",
      kind: "automatic",
      action: "Measure available room space",
    },
    {
      id: "footprint",
      label: "Footprint checked",
      state: space ? "complete" : "pending",
      kind: "automatic",
      action: "Check if it fits",
    },
  ];
  return {
    equipment: resolveEquipment(plan, id),
    space,
    door: checkDoorway(undefined),
    status,
    steps,
    completed: steps.filter((x) => x.state === "complete").length,
    total: steps.length,
    next:
      status === "Does not fit"
        ? "Compare alternative equipment"
        : (steps.find((x) => x.state === "pending")?.action ??
          "View your preparation report"),
  };
}
export function planningProgress(plan: Plan) {
  const entries = plan.selected
    .filter((id) => resolveEquipment(plan, id))
    .map((id) => readiness(plan, id));
  return {
    entries,
    completed: entries.reduce((n, x) => n + x.completed, 0),
    total: entries.reduce((n, x) => n + x.total, 0),
  };
}
