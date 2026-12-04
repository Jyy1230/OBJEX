export type CatalogueCalibration = {
  dimensions: { x: number; y: number; z: number };
  status: "matched" | "provisional";
  units: "metres";
  front: "+Z";
  floorY: number;
  deviceVerified: false;
  fixedScale: true;
};
export const catalogueCalibrations: Record<string, CatalogueCalibration> = {
  "wc-001": {
    dimensions: { x: 0.66, y: 0.94, z: 1 },
    status: "matched",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "wf-001": {
    dimensions: { x: 0.58, y: 0.88, z: 0.53 },
    status: "provisional",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "cc-001": {
    dimensions: { x: 0.47, y: 0.94, z: 0.7 },
    status: "matched",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
};
export function matchesConfiguredDimensions(
  actual: { x: number; y: number; z: number },
  config: CatalogueCalibration,
) {
  return (["x", "y", "z"] as const).every(
    (axis) =>
      Number.isFinite(actual[axis]) &&
      Math.abs(actual[axis] - config.dimensions[axis]) <= 0.002,
  );
}
export function quickLookLaunchUrl(url: string, fixed: boolean) {
  const parts = url.split("#");
  const params = new URLSearchParams(parts[1] ?? "");
  if (fixed) params.set("allowsContentScaling", "0");
  return parts[0] + (params.size ? "#" + params : "");
}
