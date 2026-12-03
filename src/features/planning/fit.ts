export type Measurements = { width: number; depth: number; roomWidth: number; roomDepth: number; clearance: number };
export function checkFit(m: Measurements) {
  const { width, depth, roomWidth, roomDepth, clearance } = m;
  if (![width, depth, roomWidth, roomDepth].every(n => Number.isFinite(n) && n > 0 && n <= 10000) || !Number.isFinite(clearance) || clearance < 0 || clearance > 10000) throw new Error("Enter valid centimetre measurements. Width and depth must be greater than zero (maximum 10,000 cm).");
  const remainingWidth = roomWidth - width, remainingDepth = roomDepth - depth;
  const state = remainingWidth < 0 || remainingDepth < 0 ? "Does Not Fit" : remainingWidth < clearance * 2 || remainingDepth < clearance * 2 ? "Needs Review" : "Footprint Fits";
  return { state, remainingWidth, remainingDepth };
}
