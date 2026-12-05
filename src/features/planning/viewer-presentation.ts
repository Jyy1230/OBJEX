import type { CatalogueCalibration } from "./calibration";
import { findEquipment } from "./catalogue";
export function viewerGuidanceTitle(
  calibration: CatalogueCalibration | undefined,
  dimensionMatch: boolean | null,
) {
  return calibration?.status === "matched" && dimensionMatch === true
    ? "Fixed-scale AR preview"
    : "Approximate-size preview";
}

export function modelHeightContext(id: string, modelHeight: number) {
  const h = findEquipment(id)?.research?.adjustableHeight;
  if (!h) return undefined;
  const label = h.label
    .replace(/^Listed /i, "")
    .replace(/\s*\(.*\)/, "")
    .toLowerCase();
  return `Model height: ${Math.round(modelHeight * 100)} cm. Listed ${label}: ${h.min}–${h.max} cm${h.label.includes("platform") ? " (height reference unconfirmed)" : ""}.`;
}
