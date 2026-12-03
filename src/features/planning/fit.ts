export type Measurements = { width: number; depth: number; roomWidth: number; roomDepth: number; clearance: number };
export function checkFit(m: Measurements) {
  const { width, depth, roomWidth, roomDepth, clearance } = m;
  if (![width, depth, roomWidth, roomDepth].every(n => Number.isFinite(n) && n > 0 && n <= 10000) || !Number.isFinite(clearance) || clearance < 0 || clearance > 10000) throw new Error("Enter valid centimetre measurements. Width and depth must be greater than zero (maximum 10,000 cm).");
  const remainingWidth = roomWidth - width, remainingDepth = roomDepth - depth;
  const state: "Does Not Fit" | "Needs Review" | "Footprint Fits" = remainingWidth < 0 || remainingDepth < 0 ? "Does Not Fit" : remainingWidth < clearance * 2 || remainingDepth < clearance * 2 ? "Needs Review" : "Footprint Fits";
  return { state, remainingWidth, remainingDepth };
}

export type PlanningMeasurements = Partial<Measurements> & {
  height?: number;
  confirmed?: boolean;
  orientation?: "auto" | "original" | "rotated";
  source?: string;
  sourceDate?: string;
};

/** Rectangle orientations only; never modifies the 3D asset or implies clinical clearance. */
export function assessSpace(m: PlanningMeasurements) {
  if (m.confirmed !== true) throw new Error("Confirm the physical equipment dimensions before checking fit. Model dimensions alone are visual-only.");
  if (m.orientation && !["auto", "original", "rotated"].includes(m.orientation)) throw new Error("Choose a valid orientation.");
  const original = { ...checkFit(m as Measurements), orientation: "original" as const, width: m.width!, depth: m.depth! };
  const rotated = { ...checkFit({ ...m, width: m.depth, depth: m.width } as Measurements), orientation: "rotated" as const, width: m.depth!, depth: m.width! };
  const rank = { "Footprint Fits": 2, "Needs Review": 1, "Does Not Fit": 0 };
  const chosen = m.orientation === "rotated" ? rotated : m.orientation === "original" ? original : rank[rotated.state] > rank[original.state] ? rotated : original;
  return { ...chosen, original, rotated };
}
