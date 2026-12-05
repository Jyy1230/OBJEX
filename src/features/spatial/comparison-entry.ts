import { selectableEquipment, resolveEquipment } from "./store";
import type { Plan, SpatialMeasurements } from "./types";
export type ComparisonDraft = {
  category: string;
  left: string;
  right: string;
  room: SpatialMeasurements;
  sizes: Record<string, SpatialMeasurements>;
};
/** An explicit product entry determines category; old incompatible selections never override it. */
export function comparisonEntry(
  plan: Plan,
  id: string,
  draft?: ComparisonDraft,
) {
  const item = resolveEquipment(plan, id);
  const category = item?.category ?? draft?.category ?? "Hospital Beds";
  const options = selectableEquipment(plan).filter(
    (i) => i.category === category,
  );
  const compatible = draft?.category === category;
  const has = (value: string | undefined) =>
    options.some((i) => i.id === value);
  const left =
    compatible && has(draft.left)
      ? draft.left
      : has(id)
        ? id
        : (options[0]?.id ?? "");
  const right =
    compatible && has(draft.right) && draft.right !== left ? draft.right : "";
  return { category, left, right };
}
