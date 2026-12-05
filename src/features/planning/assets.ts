import { validId } from "../spatial/store";
import {
  findEquipment,
  equipment,
  legacyEquipment,
  retiredEquipment,
  type EquipmentId,
} from "./catalogue";
export type EquipmentModel = {
  src: string;
  alt: string;
  source: string;
  licence: string;
  usdz?: string;
  thumbnail?: string;
  generationSource?: string;
  attribution?: string;
  physicalDimensionSource?: string;
  verificationStatus?: "unverified" | "user-confirmed" | "supplier-confirmed";
  preparationStatus?: "unprepared" | "prepared" | "tested-on-device";
};
export type EquipmentAsset = {
  equipmentId: EquipmentId;
  illustration: string;
  model: EquipmentModel | null;
  verificationStatus: "unverified" | "user-confirmed" | "supplier-confirmed";
  preparationStatus:
    "not-provided" | "unprepared" | "prepared" | "tested-on-device";
};
/** Only link a licensed, reviewed model that actually matches this equipment. No sample fallback. */
export const equipmentAssets: Record<EquipmentId, EquipmentAsset> =
  Object.fromEntries(
    [...equipment, ...retiredEquipment, ...legacyEquipment].map((item) => {
      const v2 = ["bed-003", "bed-004"].includes(item.id);
      const v3 = [
        "bed-001",
        "lew-01",
        "lew-02",
        "wa-002",
        "cc-002",
        "mc-001",
        "pl-001",
      ].includes(item.id);
      const supplied =
        v2 || v3 || ["wc-001", "wf-001", "cc-001"].includes(item.id);
      const version = v3 ? "v3" : v2 ? "v2" : "v1";
      return [
        item.id,
        {
          equipmentId: item.id,
          illustration: supplied
            ? `/images/products/${item.id}.webp`
            : item.image === "hoist"
              ? "/images/hoist-category.svg"
              : `/images/clay-${item.image}.webp`,
          verificationStatus: "unverified",
          preparationStatus: supplied ? "prepared" : "not-provided",
          model: supplied
            ? {
                src: `/models/catalogue/${version}/${item.id}.glb`,
                usdz: `/models/catalogue/${version}/${item.id}.usdz`,
                alt: `${item.name}, Hi3D-generated model`,
                source: "User-supplied Hi3D export",
                licence:
                  "Supplied by project owner for RUANG integration; supplier image rights not established.",
                generationSource: "Hi3D platform export",
                attribution: "Hi3D-generated model",
                verificationStatus: "unverified",
                preparationStatus: "prepared",
              }
            : null,
        },
      ];
    }),
  ) as Record<EquipmentId, EquipmentAsset>;
export const chairSample = {
  name: "Sheen Chair",
  src: "/models/sheen-chair/SheenChair.glb",
  description: "Licensed lounge chair sample — not care equipment.",
  licence: "CC0 1.0",
  licenceUrl: "/models/sheen-chair/LICENSE.txt",
};
export function equipmentContext(value: unknown) {
  return typeof value === "string" ? findEquipment(value) : undefined;
}
export function contextPath(path: string, value?: string) {
  return validId(value)
    ? `${path}?equipment=${encodeURIComponent(value)}`
    : path;
}
export function assetForEquipment(value: string) {
  const item = equipmentContext(value);
  return item ? equipmentAssets[item.id] : undefined;
}
