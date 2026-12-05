import { assessPlanning } from "./engine";
import type { SpatialMeasurements } from "./types";
export const validDimension = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n > 0 && n <= 10000;
export const footprintKey = (m: SpatialMeasurements) =>
  JSON.stringify([m.width, m.depth, m.roomWidth, m.roomDepth]);
export function measurementError(m: SpatialMeasurements, room = false) {
  if (![m.width, m.depth].every(validDimension))
    return "Enter equipment width and length greater than 0 and up to 10,000 cm.";
  if (room && ![m.roomWidth, m.roomDepth].every(validDimension))
    return "Enter room width and length greater than 0 and up to 10,000 cm.";
}
/** Numeric eligibility is not physical verification. The legacy engine's confirmation
 * flag is adapted transiently; it is NEVER written back as a user confirmation. */
export function footprint(m: SpatialMeasurements | undefined) {
  if (!m || measurementError(m, true)) return null;
  return assessPlanning({
    ...m,
    height: undefined,
    mode: "basic",
    orientation: "auto",
    confirmed: true,
  });
}
export function checkedFootprint(m: SpatialMeasurements | undefined) {
  return m && m.footprintCheck === footprintKey(m) ? footprint(m) : null;
}
export function recordFootprint(m: SpatialMeasurements): SpatialMeasurements {
  if (measurementError(m, true)) throw Error(measurementError(m, true));
  // Historical allowances/orientation remain intact, outside the active footprint scope.
  return { ...m, footprintCheck: footprintKey(m) };
}
export function fitStatus(m: SpatialMeasurements | undefined) {
  if (!m || measurementError(m, true)) return "Measurements needed";
  const r = checkedFootprint(m);
  return r ? (r.footprintFits ? "Fits" : "Does not fit") : "Not checked yet";
}
export function spaceSentence(r: NonNullable<ReturnType<typeof footprint>>) {
  return (
    [
      r.unusedWidth < 0
        ? `${Number((-r.unusedWidth).toFixed(2))} cm more width needed`
        : `${Number(r.unusedWidth.toFixed(2))} cm remaining in width`,
      r.unusedDepth < 0
        ? `${Number((-r.unusedDepth).toFixed(2))} cm more length needed`
        : `${Number(r.unusedDepth.toFixed(2))} cm remaining in length`,
    ].join(" · ") + "."
  );
}
export function basis(m: SpatialMeasurements) {
  return m.measurementOrigin === "user"
    ? "User-entered measurements"
    : m.confirmed
      ? "Previously user-confirmed measurements"
      : m.source
        ? "Source-listed measurements; not physically verified"
        : "Entered measurements; source not supplied";
}

export function orientationPreview(m: SpatialMeasurements) {
  const r = footprint(m);
  if (!r) return null;
  return {
    ...r,
    ...(m.orientation === "rotated"
      ? r.rotated
      : m.orientation === "original"
        ? r.original
        : {}),
  };
}
