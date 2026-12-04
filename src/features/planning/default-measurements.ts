import { findEquipment } from "./catalogue";
import type { SpatialMeasurements } from "../spatial/types";
/** Defaults fill only absent fields on an unconfirmed item, never overwrite saved values. */
export function catalogueMeasurements(
  id: string,
  saved: SpatialMeasurements = {},
): SpatialMeasurements {
  const r = findEquipment(id)?.research;
  if (!r || saved.confirmed === true) return { ...saved };
  return {
    width: r.dimensions.width,
    depth: r.dimensions.depth,
    ...(r.dimensions.height !== undefined
      ? { height: r.dimensions.height }
      : {}),
    source: `${r.supplier} supplier research${r.provisional ? " — provisional footprint" : ""}: ${r.source}`,
    sourceDate: r.date,
    ...saved,
    confirmed: false,
  };
}
