import type { Plan } from "./types";
import { emptyPlan, resolveEquipment } from "./store";
/** A report capability is a saved ID, never a name or implicit all-items selection. */
export function equipmentReportPlan(
  plan: Plan,
  id: string | undefined,
): Plan | null {
  if (!id || !plan.selected.includes(id) || !resolveEquipment(plan, id))
    return null;
  return {
    ...emptyPlan(),
    selected: [id],
    measurements: plan.measurements[id] ? { [id]: plan.measurements[id] } : {},
    customEquipment: plan.customEquipment[id]
      ? { [id]: plan.customEquipment[id] }
      : {},
    doorways: plan.doorways[id] ? { [id]: plan.doorways[id] } : {},
    optional: plan.optional[id] ? { [id]: plan.optional[id] } : {},
    preparation: plan.preparation[id] ? { [id]: plan.preparation[id] } : {},
    preferred: plan.preferred === id ? id : undefined,
  };
}
export function removeSavedEquipment(plan: Plan, id: string): Plan {
  return {
    ...plan,
    selected: plan.selected.filter((x) => x !== id),
    preferred: plan.preferred === id ? undefined : plan.preferred,
  };
}
export function reportFileStem(name: string, id: string) {
  const safe = name
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}-]+/gu, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 100);
  return `RUANG_${safe || id}_Report`;
}
