import type { Category } from "../spatial/types";
export type EquipmentId =
  | "wa-002"
  | "cc-002"
  | "mc-001"
  | "pl-001"
  | "bed-001"
  | "bed-002"
  | "bed-003"
  | "bed-004"
  | "h-001"
  | "lew-01"
  | "lew-02"
  | "wc-001"
  | "wc-002"
  | "wf-001"
  | "cc-001"
  | "care-bed"
  | "wheelchair"
  | "walking-frame"
  | "commode";
export type ResearchPrice = {
  amount: number;
  kind: "purchase" | "monthly-rental" | "rental-package";
  promotional?: boolean;
  quantity?: number;
  periodMonths?: number;
  quantityLabel?: string;
  terms?: string;
};
export type ProductResearch = {
  supplier: string;
  source: string;
  date: string;
  dimensions: { width?: number; depth?: number; height?: number };
  adjustableHeight?: { min: number; max: number; label: string };
  heightNote?: string;
  provisional?: boolean;
  maxLoadKg?: number;
  weight: string;
  price: ResearchPrice;
  alternativePrices?: ResearchPrice[];
  configurations?: {
    name: string;
    dimensions: { width: number; depth: number; height?: number };
  }[];
  listedDimensions?: { width?: number; depth?: number; height?: number };
  heightRange?: { min: number; max: number; label: string };
  requiresMeasuredFootprint?: boolean;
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
  modelNotice?: string;
  research?: ProductResearch;
};
const date = "2026-12-04";
const researchedEquipment: readonly CatalogueItem[] = [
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
      date: "2026-12-05",
      dimensions: {
        width: 96,
        depth: 205,
      },
      heightNote:
        "Listed height 50 cm may describe the platform, not full external height.",
      maxLoadKg: 150,
      weight: "55 kg",
      price: {
        amount: 150,
        kind: "monthly-rental",
      },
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
      date: "2026-12-04",
      dimensions: {
        width: 96,
        depth: 205,
      },
      heightNote:
        "Listed adjustable height 43–65 cm may describe the platform, not full external height.",
      maxLoadKg: 150,
      weight: "90 kg",
      price: {
        amount: 250,
        kind: "monthly-rental",
      },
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
      date: "2026-12-04",
      dimensions: {
        width: 66,
        depth: 100,
        height: 94,
      },
      maxLoadKg: 100,
      weight: "13 or 14 kg — unconfirmed",
      price: {
        amount: 599,
        kind: "purchase",
      },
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
      date: "2026-12-04",
      dimensions: {
        width: 54,
        depth: 87,
        height: 90,
      },
      maxLoadKg: 100,
      weight: "9.8 kg",
      price: {
        amount: 599,
        kind: "purchase",
      },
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
      date: "2026-12-04",
      dimensions: {
        width: 58,
        depth: 53,
      },
      heightNote:
        "Upper handgrip height 79–97 cm; overall external height is not confirmed.",
      provisional: true,
      maxLoadKg: 135,
      weight: "2.7 kg",
      price: {
        amount: 169.8,
        kind: "purchase",
      },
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
      date: "2026-12-04",
      dimensions: {
        width: 47,
        depth: 70,
        height: 94,
      },
      maxLoadKg: 120,
      weight: "18 kg",
      price: {
        amount: 1500,
        kind: "purchase",
        promotional: true,
      },
      features: ["Transfer and commode functions"],
      packaging:
        "70 × 55 × 31 cm — packaging only, not confirmed equipment transport dimensions.",
      notes: [
        "Promotional price requires a current supplier quotation.",
        "Packaging is not the equipment’s transport width.",
      ],
    },
  },
  {
    id: "bed-003",
    name: "Remeds Manual Triple Crank Hospital Bed",
    category: "Hospital Beds",
    image: "bed",
    description:
      "Manual triple-crank hospital bed with a researched 100 × 207 cm footprint. Confirm the actual bed configuration and access space.",
    research: {
      supplier: "Remeds",
      source: "https://www.remeds.co/medical-equipment-rental-program",
      date: "2026-12-04",
      dimensions: {
        width: 100,
        depth: 207,
      },
      adjustableHeight: {
        min: 48,
        max: 72,
        label:
          "Listed adjustable height (platform datum requires confirmation)",
      },
      heightNote:
        "Listed adjustable height 48–72 cm may describe the bed platform, not full external height. The model's overall geometry height is separate.",
      maxLoadKg: 130,
      weight: "Not listed",
      price: {
        amount: 200,
        kind: "monthly-rental",
      },
      alternativePrices: [
        { amount: 450, kind: "rental-package", periodMonths: 3 },
      ],
      features: ["Manual triple-crank adjustment"],
      notes: [
        "Alternative researched rental package: RM450 for 3 months; confirm current quotation.",
        "Bed rental excludes mattress.",
        "Overall physical height and transport configuration require supplier confirmation.",
      ],
    },
  },
  {
    id: "bed-004",
    name: "Remeds Ultra-Low 3-Functions Electric Hospital Bed",
    category: "Hospital Beds",
    image: "bed",
    description:
      "Ultra-low electric hospital bed with a researched 100 × 207 cm footprint. Listed height adjustment is not a confirmed overall external height.",
    research: {
      supplier: "Remeds",
      source: "https://www.remeds.co/medical-equipment-rental-program",
      date: "2026-12-04",
      dimensions: {
        width: 100,
        depth: 207,
      },
      adjustableHeight: {
        min: 20,
        max: 60,
        label:
          "Listed adjustable height (platform datum requires confirmation)",
      },
      heightNote:
        "Listed adjustable height 20–60 cm may describe the bed platform, not full external height. The low model pose is one visual configuration.",
      maxLoadKg: 130,
      weight: "Not listed",
      price: {
        amount: 320,
        kind: "monthly-rental",
      },
      alternativePrices: [
        { amount: 800, kind: "rental-package", periodMonths: 3 },
      ],
      features: [
        "Electric bed with three functions",
        "Ultra-low configuration",
      ],
      notes: [
        "Alternative researched rental package: RM800 for 3 months; confirm current quotation.",
        "Bed rental excludes mattress.",
        "Overall physical height and transport configuration require supplier confirmation.",
      ],
    },
  },
  {
    id: "h-001",
    modelNotice: "3D/AR preview unavailable",
    name: "iElder Electric Patient Lift Hoist with Sling",
    category: "Patient Lifts / Hoists",
    image: "hoist",
    description:
      "Electric patient lift hoist with sling, model ALFM009 / 800/10011DY. Discuss the actual equipment configuration, operational space and suitability with the supplier and care team.",
    research: {
      supplier: "iElder Asia",
      source: "https://ielder.asia/products/electric-patient-lift-with-sling",
      date: "2026-12-04",
      dimensions: {
        width: 62.5,
        depth: 119,
      },
      adjustableHeight: {
        min: 108,
        max: 187,
        label: "Supplier-listed adjustable height",
      },
      heightNote:
        "Adjustable height is listed as 108–187 cm; a single fixed overall height is not confirmed.",
      maxLoadKg: 200,
      weight: "Not listed",
      price: {
        amount: 3500,
        kind: "purchase",
      },
      features: [
        "Electric patient lift",
        "Sling included in researched product name",
        "Model ALFM009 / 800/10011DY",
      ],
      notes: [
        "A prepared matching 3D/AR model is currently unavailable. Use confirmed physical dimensions for planning.",
        "Preliminary model proportions differ from supplier dimensions; physical scale is unverified. Do not use model geometry to decide fit.",
        "Operational, sling and caregiver clearance are not included in the rectangular footprint. Confirm the actual configuration.",
      ],
    },
  },
  {
    id: "lew-01",
    name: "LEW-01 Electric Wheelchair",
    category: "Wheelchairs",
    image: "wheelchair",
    description:
      "Electric wheelchair with source-listed overall dimensions; confirm the actual configuration with Wellcare Medical.",
    research: {
      supplier: "Wellcare Medical",
      source: "https://wellcaremedical.com.my/rental/",
      date: "2026-12-05",
      dimensions: {
        width: 61.12,
        depth: 94.82,
        height: 91.24,
      },
      maxLoadKg: 100,
      weight: "Not listed",
      price: {
        amount: 280,
        kind: "monthly-rental",
      },
      features: ["Electric wheelchair", "Seat cushion width: 41 cm"],
      notes: [
        "Dimensions from updated supplied research; geometry matches this configuration. Not independently physically verified.",
      ],
    },
  },
  {
    id: "lew-02",
    name: "LEW-02 Electric Wheelchair",
    category: "Wheelchairs",
    image: "wheelchair",
    description:
      "Electric wheelchair with approximate dimensions from updated supplied research.",
    research: {
      supplier: "Wellcare Medical",
      source: "https://wellcaremedical.com.my/rental/",
      date: "2026-12-05",
      dimensions: {
        width: 73,
        depth: 95.2,
        height: 98.3,
      },
      maxLoadKg: 100,
      weight: "Not listed",
      price: {
        amount: 200,
        kind: "monthly-rental",
      },
      features: ["Electric wheelchair", "Scaled seat width: 46 cm"],
      notes: [
        "Approximate/model-derived dimensions in updated research. Confirm actual overall dimensions before relying on fit.",
      ],
      provisional: true,
    },
  },
  {
    id: "wa-002",
    name: "Movease Aluminium Height Adjustable Quad Cane Wide Base",
    category: "Walking Aids",
    image: "walker",
    description:
      "Overall physical width and length are unknown. Enter actual overall footprint before checking fit.",
    research: {
      supplier: "AA Pharmacy",
      source:
        "https://aapharmacy.com.my/products/movease-aluminium-height-adjustable-quad-cane-wide-base",
      date: "2026-12-05",
      dimensions: {},
      weight: "Not listed",
      price: {
        amount: 44.9,
        kind: "purchase",
      },
      features: ["Handle length: 10 cm"],
      notes: [
        "Overall physical width and length are unknown. Enter actual overall footprint before checking fit.",
        "Geometry is approximately 29.62 × 28.65 × 71 cm; not confirmed physical footprint.",
      ],
      maxLoadKg: 100,
      adjustableHeight: {
        min: 71,
        max: 93,
        label: "Adjustable overall height",
      },
    },
  },
  {
    id: "cc-002",
    name: "Bion Commode Stationary 103",
    category: "Commode Chairs",
    image: "commode",
    description:
      "Height varies by configuration; GLB and default dimensions represent the 89 cm minimum.",
    research: {
      supplier: "Bion Malaysia",
      source:
        "https://bion.my/products/bion-commode-stationary-103?variant=41582202638",
      date: "2026-12-05",
      dimensions: {
        width: 55,
        depth: 55,
        height: 89,
      },
      weight: "Not listed",
      price: {
        amount: 256.3,
        kind: "purchase",
      },
      features: [
        "Stationary commode chair",
        "Model represents minimum-height configuration: 89 cm",
      ],
      notes: [
        "Height varies by configuration; GLB and default dimensions represent the 89 cm minimum.",
      ],
      maxLoadKg: 100,
      adjustableHeight: {
        min: 89,
        max: 99,
        label: "Adjustable overall height",
      },
    },
  },
  {
    id: "mc-001",
    name: "CUCKOO BESPOKE Massage Lounger",
    category: "Comfort & Wellness",
    image: "lounger",
    description:
      "Upright dimensions are the default. Enter reclined dimensions manually to check that configuration.",
    research: {
      supplier: "CUCKOO Malaysia",
      source:
        "https://www.cuckoo.com.my/products/massage-chair/bespoke-massage-lounger",
      date: "2026-12-05",
      dimensions: {
        width: 65,
        depth: 120,
        height: 106,
      },
      weight: "Not listed",
      price: {
        amount: 6500,
        kind: "purchase",
      },
      features: [
        "Model CMC-OS3161P",
        "Upright configuration supplied; no reclining animation supplied",
      ],
      notes: [
        "Upright dimensions are the default. Enter reclined dimensions manually to check that configuration.",
        "Reclined: 65 × 140 × 84 cm.",
      ],
      maxLoadKg: 100,
      alternativePrices: [
        {
          amount: 99,
          kind: "monthly-rental",
          terms: "5-year rental plan",
        },
      ],
      configurations: [
        {
          name: "Upright",
          dimensions: {
            width: 65,
            depth: 120,
            height: 106,
          },
        },
        {
          name: "Reclined",
          dimensions: {
            width: 65,
            depth: 140,
            height: 84,
          },
        },
      ],
    },
  },
  {
    id: "pl-001",
    name: "Sansevieria (Snake Plant)",
    category: "Home & Living",
    image: "plant",
    description:
      "Actual overall foliage footprint is unknown. Enter actual width and length before checking fit.",
    research: {
      supplier: "Bloomspace Malaysia",
      source: "https://www.bloomspace.co/products/easy-living-gift-set",
      date: "2026-12-05",
      dimensions: {},
      weight: "Not listed",
      price: {
        amount: 149,
        kind: "purchase",
        quantity: 3,
        quantityLabel: "set of 3",
      },
      features: [
        "One plant and pot shown in the model",
        "Listed width/length: 10 × 10 cm; may refer to pot only",
        "Listed height: 15–20 cm",
      ],
      notes: [
        "Actual overall foliage footprint is unknown. Enter actual width and length before checking fit.",
        "Model geometry is approximately 13.02 × 18.58 × 20 cm and is not substituted for physical dimensions.",
      ],
      listedDimensions: {
        width: 10,
        depth: 10,
      },
      heightRange: {
        min: 15,
        max: 20,
        label: "Listed plant/pot height",
      },
      requiresMeasuredFootprint: true,
    },
  },
];
export const retiredEquipment = researchedEquipment.filter((item) =>
  ["bed-002", "wc-002", "h-001"].includes(item.id),
);
export const equipment = researchedEquipment.filter(
  (item) => !retiredEquipment.includes(item),
);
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
  return [...equipment, ...retiredEquipment, ...legacyEquipment].find(
    (item) => item.id === id,
  );
}
export function researchPriceLabel(p: ResearchPrice) {
  const amount = `RM${p.amount.toLocaleString("en-MY", { minimumFractionDigits: p.amount % 1 ? 2 : 0 })}`;
  return `${amount}${p.quantityLabel ? `/${p.quantityLabel}` : p.kind === "monthly-rental" ? "/month rental" : p.kind === "rental-package" ? `/${p.periodMonths} months rental` : " purchase"}${p.terms ? ` · ${p.terms}` : ""}${p.promotional ? " · promotional" : ""}`;
}
export function priceLabel(item: CatalogueItem) {
  const r = item.research;
  return r
    ? [r.price, ...(r.alternativePrices ?? [])]
        .map(researchPriceLabel)
        .join(" / ")
    : "Price not supplied";
}
