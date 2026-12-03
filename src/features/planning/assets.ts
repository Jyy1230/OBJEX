import { validId } from "../spatial/store";
import { findEquipment, type EquipmentId } from "./catalogue";
export type EquipmentModel = { src: string; alt: string; source: string; licence: string; usdz?:string; thumbnail?:string; generationSource?:string; attribution?:string; physicalDimensionSource?:string; verificationStatus?:"unverified"|"user-confirmed"|"supplier-confirmed"; preparationStatus?:"unprepared"|"prepared"|"tested-on-device" };
type EquipmentAsset = { equipmentId:EquipmentId; illustration: string; model: EquipmentModel | null; verificationStatus:"unverified"|"user-confirmed"|"supplier-confirmed"; preparationStatus:"not-provided"|"unprepared"|"prepared"|"tested-on-device" };
/** Only link a licensed, reviewed model that actually matches this equipment. No sample fallback. */
export const equipmentAssets: Record<EquipmentId, EquipmentAsset> = {
  "care-bed": { equipmentId:"care-bed",verificationStatus:"unverified",preparationStatus:"not-provided",illustration: "/images/clay-bed.webp", model: null },
  wheelchair: { equipmentId:"wheelchair",verificationStatus:"unverified",preparationStatus:"not-provided",illustration: "/images/clay-wheelchair.webp", model: null },
  "walking-frame": { equipmentId:"walking-frame",verificationStatus:"unverified",preparationStatus:"not-provided",illustration: "/images/clay-walker.webp", model: null },
  commode: { equipmentId:"commode",verificationStatus:"unverified",preparationStatus:"not-provided",illustration: "/images/clay-commode.webp", model: null },
};
export const chairSample = { name: "Sheen Chair", src: "/models/sheen-chair/SheenChair.glb", description: "Licensed lounge chair sample — not care equipment.", licence: "CC0 1.0", licenceUrl: "/models/sheen-chair/LICENSE.txt" };
export function equipmentContext(value: unknown) { return typeof value === "string" ? findEquipment(value) : undefined; }
export function contextPath(path: string, value?: string) { return validId(value) ? `${path}?equipment=${encodeURIComponent(value)}` : path; }
export function assetForEquipment(value: string) { const item = equipmentContext(value); return item ? equipmentAssets[item.id] : undefined; }
