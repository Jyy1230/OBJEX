export type ModelDimensions = { x: number; y: number; z: number };
export type ImportedScale = { factor: number; reason: "small" | "oversized" | null; dimensions: ModelDimensions };

/** Visual-preview sizing only; never infer or overwrite physical product dimensions. */
export function importedPreviewScale(original: ModelDimensions): ImportedScale {
  const values = [original.x, original.y, original.z];
  if (!values.every(value => Number.isFinite(value) && value >= 0) || Math.max(...values) === 0) throw new Error("The imported model has no usable dimensions for AR.");
  const longest = Math.max(...values);
  const reason = longest < 0.05 ? "small" : longest > 10 ? "oversized" : null;
  // Tiny/huge models target 30 cm height. Cap longest side at 3m for extreme
  // aspect ratios; truly flat geometry uses a 30cm longest side instead.
  const factor = !reason ? 1 : original.y > 1e-9 ? Math.min(0.3 / original.y, 3 / longest) : 0.3 / longest;
  return { factor, reason, dimensions: { x: original.x * factor, y: original.y * factor, z: original.z * factor } };
}
