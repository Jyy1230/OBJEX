import { catalogueMeasurements } from "../planning/default-measurements";
import { checkedFootprint } from "./footprint";
import type { Plan, SpatialMeasurements } from "./types";

/** Save membership without calculating a fit or replacing any existing measurements. */
export function saveEquipment(plan: Plan, id: string): Plan {
  return {
    ...plan,
    selected: [...new Set([...plan.selected, id])],
    measurements: plan.measurements[id]
      ? plan.measurements
      : { ...plan.measurements, [id]: catalogueMeasurements(id) },
  };
}
export function savedEquipmentStatus(m: SpatialMeasurements | undefined) {
  const result = checkedFootprint(m);
  return result
    ? result.footprintFits
      ? "Fits"
      : "Does not fit"
    : "Not checked";
}
