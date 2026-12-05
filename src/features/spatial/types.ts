import type { ReviewedSpecifications } from "../ai/contracts";
import type { PlanningMeasurements } from "../planning/fit";
export const sides = ["left", "right", "front", "rear"] as const;
export type Side = (typeof sides)[number];
export const purposes = [
  "Caregiver access",
  "Patient transfer area",
  "Walking space",
  "Equipment access",
  "Custom allowance",
] as const;
export type Allowance = { value?: number; purpose: string };
export type Allowances = Record<Side, Allowance>;
export type SpatialMeasurements = PlanningMeasurements & {
  footprintCheck?: string;
  previewOrientation?: "original" | "rotated";
  measurementOrigin?: "user" | "supplier";
  reviewedSpecifications?: ReviewedSpecifications;
  specificationReviewedAt?: string;
  comparisonDoorwayWidth?: number;
  comparisonDoorwayExtra?: number;
  mode?: "basic" | "advanced";
  allowances?: Allowances;
  allowancesConfirmed?: boolean;
};
export type DoorwayInput = {
  doorwayWidth?: number;
  transportWidth?: number;
  extra?: number;
  configuration?: "assembled" | "folded" | "disassembled" | "custom";
  confirmed?: boolean;
};
export const equipmentCategories = [
  "Hospital Beds",
  "Wheelchairs",
  "Walking Aids",
  "Commode Chairs",
  "Patient Lifts / Hoists",
  "Comfort & Wellness",
  "Home & Living",
  "Other",
] as const;
export type Category = (typeof equipmentCategories)[number];
export type CustomEquipment = {
  id: string;
  name: string;
  category: Category;
  referenceImage?: string;
  supplier?: string;
  notes?: string;
};
export type OptionalSteps = { doorway?: "na"; allowances?: "na" };
export type Plan = {
  version: 2;
  selected: string[];
  measurements: Record<string, SpatialMeasurements>;
  checklist: string[];
  preferred?: string;
  customEquipment: Record<string, CustomEquipment>;
  doorways: Record<string, DoorwayInput>;
  optional: Record<string, OptionalSteps>;
  preparation: Record<string, { delivery?: boolean; careTeam?: boolean }>;
  scenario?: SpatialMeasurements;
};
export function blankAllowances(): Allowances {
  return {
    left: { purpose: "Custom allowance" },
    right: { purpose: "Custom allowance" },
    front: { purpose: "Custom allowance" },
    rear: { purpose: "Custom allowance" },
  };
}
