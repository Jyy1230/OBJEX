import type { Category } from "../spatial/types";
export type EquipmentId =
  | "bed-001"
  | "bed-002"
  | "wc-001"
  | "wc-002"
  | "wf-001"
  | "cc-001"
  | "care-bed"
  | "wheelchair"
  | "walking-frame"
  | "commode";
export type ProductResearch = {
  supplier: string;
  source: string;
  date: string;
  dimensions: { width: number; depth: number; height?: number };
  heightNote?: string;
  provisional?: boolean;
  maxLoadKg: number;
  weight: string;
  price: {
    amount: number;
    kind: "purchase" | "monthly-rental";
    promotional?: boolean;
  };
  features: string[];
  folded?: string;
  packaging?: string;
  notes: string[];
};
export type CatalogueItem = {
  id: EquipmentId;
  name: string;
  category: Category;
  image: string;
  description: string;
  research?: ProductResearch;
};
const date = "2026-12-04";
export const equipment: readonly CatalogueItem[] = [
  {
    id: "bed-001",
    name: "VITARIS 2 Function Manual Bed",
    category: "Hospital Beds",
    image: "bed",
    description:
      "Manual backrest and footrest adjustment. Plan the external footprint and your selected access space.",
    research: {
      supplier: "Wellcare Medical",
      source: "https://wellcaremedical.com.my/rental/",
      date,
      dimensions: { width: 96, depth: 205 },
      heightNote:
        "Listed height 50 cm may describe the platform, not full external height.",
      maxLoadKg: 150,
      weight: "55 kg",
      price: { amount: 150, kind: "monthly-rental" },
      features: ["Backrest 0–85°", "Footrest 0–45°"],
      notes: [
        "Rental excludes mattress.",
        "Full external height requires supplier confirmation.",
      ],
    },
  },
  {
    id: "bed-002",
    name: "VITARIS 3 Function Manual Bed",
    category: "Hospital Beds",
    image: "bed",
    description:
      "Manual bed with backrest, footrest and listed height adjustment.",
    research: {
      supplier: "Wellcare Medical",
      source: "https://wellcaremedical.com.my/rental/",
      date,
      dimensions: { width: 96, depth: 205 },
      heightNote:
        "Listed adjustable height 43–65 cm may describe the platform, not full external height.",
      maxLoadKg: 150,
      weight: "90 kg",
      price: { amount: 250, kind: "monthly-rental" },
      features: ["Backrest 0–75°", "Footrest 0–35°", "Height adjustment"],
      notes: [
        "Rental excludes mattress.",
        "Full external height requires supplier confirmation.",
      ],
    },
  },
  {
    id: "wc-001",
    name: "Lynx Lite 20-inch",
    category: "Wheelchairs",
    image: "wheelchair",
    description:
      "Self-propelled or caregiver-assisted wheelchair from Neolee Rehab Supply.",
    research: {
      supplier: "Neolee Rehab Supply",
      source:
        "https://www.neolee.com.my/products/lynx-lite-20in-compact-wheelchair/",
      date,
      dimensions: { width: 66, depth: 100, height: 94 },
      maxLoadKg: 100,
      weight: "13 or 14 kg — unconfirmed",
      price: { amount: 599, kind: "purchase" },
      features: ["Self-propelled or caregiver-assisted"],
      folded:
        "34 × 75 × 75 cm; axis meanings and transport configuration require confirmation.",
      notes: [
        "Weight discrepancy requires supplier confirmation.",
        "Folded dimensions are not confirmed transport widths.",
      ],
    },
  },
  {
    id: "wc-002",
    name: "Foxwheel Cabin",
    category: "Wheelchairs",
    image: "wheelchair",
    description:
      "Caregiver-assisted travel wheelchair from Neolee Rehab Supply.",
    research: {
      supplier: "Neolee Rehab Supply",
      source:
        "https://neolee.com.my/products/foxwheel-cabin-travel-wheelchair/",
      date,
      dimensions: { width: 54, depth: 87, height: 90 },
      maxLoadKg: 100,
      weight: "9.8 kg",
      price: { amount: 599, kind: "purchase" },
      features: ["Caregiver-assisted"],
      folded:
        "54 × 26 × 76 cm; axis meanings and transport configuration require confirmation.",
      notes: ["Folded dimensions are not confirmed transport widths."],
    },
  },
  {
    id: "wf-001",
    name: "Nusa Medic MM/1407",
    category: "Walking Aids",
    image: "walker",
    description:
      "Walking frame with dual-level adjustable grips. Listed footprint is provisional.",
    research: {
      supplier: "Alpro Pharmacy",
      source:
        "https://alpropharmacy.com.my/products/nusa-medic-raising-walking-frame",
      date,
      dimensions: { width: 58, depth: 53 },
      heightNote:
        "Upper handgrip height 79–97 cm; overall external height is not confirmed.",
      provisional: true,
      maxLoadKg: 135,
      weight: "2.7 kg",
      price: { amount: 169.8, kind: "purchase" },
      features: [
        "Dual-level adjustable grips",
        "Upper handgrip height 79–97 cm",
      ],
      notes: [
        "58 × 53 cm footprint is provisional.",
        "The model’s 88 cm geometry height is not a confirmed product height.",
      ],
    },
  },
  {
    id: "cc-001",
    name: "Transport and Commode Chair",
    category: "Commode Chairs",
    image: "commode",
    description: "Transport and commode functions from Sevens Care Pharmacy.",
    research: {
      supplier: "Sevens Care Pharmacy",
      source:
        "https://www.sevenscarepharmacy.com/product-page/transport-wheelchair-and-commode-chair-moving-machine",
      date,
      dimensions: { width: 47, depth: 70, height: 94 },
      maxLoadKg: 120,
      weight: "18 kg",
      price: { amount: 1500, kind: "purchase", promotional: true },
      features: ["Transfer and commode functions"],
      packaging:
        "70 × 55 × 31 cm — packaging only, not confirmed equipment transport dimensions.",
      notes: [
        "Promotional price requires a current supplier quotation.",
        "Packaging is not the equipment’s transport width.",
      ],
    },
  },
];
export const legacyEquipment: readonly CatalogueItem[] = [
  {
    id: "care-bed",
    name: "Adjustable care bed",
    category: "Hospital Beds",
    image: "bed",
    description:
      "Plan room for the bed footprint, transfers and caregiver access. Confirm the full external dimensions with your supplier.",
  },
  {
    id: "wheelchair",
    name: "Everyday wheelchair",
    category: "Wheelchairs",
    image: "wheelchair",
    description:
      "Consider doorways, turning room and transfers. Ask your supplier about the overall width, including wheels.",
  },
  {
    id: "walking-frame",
    name: "Walking frame",
    category: "Walking Aids",
    image: "walker",
    description:
      "Think about a clear route between rooms and space to move. Discuss the right walking aid with your care team.",
  },
  {
    id: "commode",
    name: "Bedside commode",
    category: "Commode Chairs",
    image: "commode",
    description:
      "Plan a practical location with privacy and caregiver access. Confirm suitability and measurements with your supplier.",
  },
];
export const categories = [...new Set(equipment.map((item) => item.category))];
export function findEquipment(id: string): CatalogueItem | undefined {
  return [...equipment, ...legacyEquipment].find((item) => item.id === id);
}
export function priceLabel(item: CatalogueItem) {
  const p = item.research?.price;
  return p
    ? `RM${p.amount.toLocaleString("en-MY", { minimumFractionDigits: p.amount % 1 ? 2 : 0 })}${p.kind === "monthly-rental" ? "/month rental" : " purchase"}${p.promotional ? " · promotional" : ""}`
    : "Price not supplied";
}
