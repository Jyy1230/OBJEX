export type CatalogueCalibration = {
  dimensions: { x: number; y: number; z: number };
  status: "matched" | "provisional";
  statusLabel?: string;
  note?: string;
  units: "metres";
  front: "+Z";
  floorY: number;
  deviceVerified: false;
  fixedScale: boolean;
};
export const catalogueCalibrations: Record<string, CatalogueCalibration> = {
  "bed-001": {
    dimensions: {
      x: 0.9599999785423279,
      y: 1.2899197340011597,
      z: 2.049999952316284,
    },
    status: "matched",
    statusLabel: "Source configuration \u00b7 Not physically verified",
    note: "Footprint matched; full model height is about 129 cm in this pose, not the listed 50 cm bed platform height.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "lew-01": {
    dimensions: {
      x: 0.6111908617682944,
      y: 0.9124256351036713,
      z: 0.9481998931500821,
    },
    status: "matched",
    statusLabel: "Source configuration \u00b7 Not physically verified",
    note: "Updated research configuration; not independently physically verified.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "lew-02": {
    dimensions: {
      x: 0.7297293115884829,
      y: 0.9829138041052043,
      z: 0.9517121990012307,
    },
    status: "provisional",
    statusLabel: "Source configuration \u00b7 Not physically verified",
    note: "Approximate/model-derived configuration; confirm actual overall dimensions.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "wa-002": {
    dimensions: {
      x: 0.296211859206305,
      y: 0.71,
      z: 0.2864889793421447,
    },
    status: "provisional",
    statusLabel: "Source configuration \u00b7 Not physically verified",
    note: "Illustrative model size only. Overall physical footprint is unknown. Enter actual width and length to check fit.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: false,
  },
  "cc-002": {
    dimensions: {
      x: 0.550000011920929,
      y: 0.8899999856948853,
      z: 0.550000011920929,
    },
    status: "matched",
    statusLabel: "Source configuration \u00b7 Not physically verified",
    note: "Minimum-height 89 cm configuration. Actual adjustable configuration may differ.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "mc-001": {
    dimensions: {
      x: 0.6499999761581421,
      y: 1.0600000023841858,
      z: 1.2000000476837158,
    },
    status: "matched",
    statusLabel: "Source configuration \u00b7 Not physically verified",
    note: "Upright configuration only; no reclining animation supplied.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "pl-001": {
    dimensions: {
      x: 0.13022735714912415,
      y: 0.20000000298023224,
      z: 0.18577148765325546,
    },
    status: "provisional",
    statusLabel: "Source configuration \u00b7 Not physically verified",
    note: "One plant shown. Approximate foliage geometry differs from listed pot dimensions; not a verified actual-size representation.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: false,
  },
  "bed-003": {
    dimensions: { x: 1, y: 1.0242110185623168, z: 2.07 },
    status: "matched",
    statusLabel: "Model footprint matched · pose-specific overall height",
    note: "Overall model height is about 102.42 cm in this pose. Listed bed height 48–72 cm may refer to the platform, not the model's full external height.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },
  "bed-004": {
    dimensions: { x: 1, y: 0.5869999878406524, z: 2.07 },
    status: "matched",
    statusLabel: "Model footprint matched · pose-specific overall height",
    note: "Overall model height is about 58.70 cm in this low pose. Listed bed height 20–60 cm may refer to the platform, not the model's full external height.",
    units: "metres",
    front: "+Z",
    floorY: 0,
    deviceVerified: false,
    fixedScale: true,
  },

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
