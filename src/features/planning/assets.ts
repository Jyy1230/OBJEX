import { findEquipment, type EquipmentId } from "./catalogue";
export type EquipmentModel = { src: string; alt: string; source: string; licence: string };
type EquipmentAsset = { illustration: string; model: EquipmentModel | null };
/** Only link a licensed, reviewed model that actually matches this equipment. No sample fallback. */
export const equipmentAssets: Record<EquipmentId, EquipmentAsset> = {
  "care-bed": { illustration: "/images/clay-bed.webp", model: null },
  wheelchair: { illustration: "/images/clay-wheelchair.webp", model: null },
  "walking-frame": { illustration: "/images/clay-walker.webp", model: null },
  commode: { illustration: "/images/clay-commode.webp", model: null },
};
export const chairSample = { name: "Sheen Chair", src: "/models/sheen-chair/SheenChair.glb", description: "Licensed lounge chair sample — not care equipment.", licence: "CC0 1.0", licenceUrl: "/models/sheen-chair/LICENSE.txt" };
export function equipmentContext(value: unknown) { return typeof value === "string" ? findEquipment(value) : undefined; }
export function contextPath(path: string, value?: string) { const item = equipmentContext(value); return item ? `${path}?equipment=${encodeURIComponent(item.id)}` : path; }
export function assetForEquipment(value: string) { const item = equipmentContext(value); return item ? equipmentAssets[item.id] : undefined; }
