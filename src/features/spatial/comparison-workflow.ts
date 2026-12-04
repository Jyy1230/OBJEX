import { assessPlanning } from "./engine";
import { sides, type SpatialMeasurements } from "./types";
export const comparisonDraftKey = "ruang:comparison-draft:v1";
export function comparisonCriteriaError(s: SpatialMeasurements): string {
  try {
    const r = assessPlanning({
      ...s,
      width: 1,
      depth: 1,
      confirmed: true,
      height: undefined,
    });
    if (r.advanced && !r.reviewed)
      return "Enter and confirm all four shared allowances.";
    if (s.mode && !["basic", "advanced"].includes(s.mode))
      return "Choose a valid planning mode.";
    if (
      s.comparisonDoorwayWidth !== undefined &&
      (!Number.isFinite(s.comparisonDoorwayWidth) ||
        s.comparisonDoorwayWidth <= 0 ||
        s.comparisonDoorwayWidth > 10000)
    )
      return "Enter a valid shared doorway width.";
    if (
      s.comparisonDoorwayExtra !== undefined &&
      (!Number.isFinite(s.comparisonDoorwayExtra) ||
        s.comparisonDoorwayExtra < 0 ||
        s.comparisonDoorwayExtra > 10000 ||
        s.comparisonDoorwayWidth === undefined)
    )
      return "Enter a valid extra allowance with a shared doorway width, or clear both optional fields.";
    if (
      s.mode === "advanced" &&
      sides.some((side) => s.allowances?.[side]?.value === undefined)
    )
      return "Enter all four allowances.";
    return "";
  } catch (e) {
    return e instanceof Error ? e.message : "Check shared criteria.";
  }
}
export function comparisonView(v: string | null) {
  return ["criteria", "results", "details", "preference"].includes(v ?? "")
    ? (v as "criteria" | "results" | "details" | "preference")
    : "setup";
}
