import {
  sideText,
  purposeText,
  arrangementText,
  modeText,
  orientationText,
} from "./control-copy";
import { findEquipment, priceLabel } from "../planning/catalogue";
import { savedAISummaryText } from "../ai/local";
import type { Plan } from "./types";
import { readiness } from "./readiness";
import { resolveEquipment } from "./store";
import { assetForEquipment } from "../planning/assets";
export const REPORT_LIMITATION =
  "This report supports home care equipment planning. It is not a clinical safety, accessibility or delivery-route assessment.";
export function reportData(plan: Plan, createdAt: string) {
  return {
    title: "RUANG — Home Care Preparation Plan",
    createdAt,
    scenario: plan.scenario,
    preferred: plan.preferred
      ? resolveEquipment(plan, plan.preferred)?.name
      : undefined,
    entries: plan.selected
      .filter((id) => resolveEquipment(plan, id))
      .map((id) => {
        const equipment = resolveEquipment(plan, id)!;
        return {
          ...readiness(plan, id),
          id,
          equipment,
          measurements: plan.measurements[id] ?? {},
          doorway: plan.doorways[id],
          optional: plan.optional[id],
          image:
            equipment.referenceImage ?? assetForEquipment(id)?.illustration,
        };
      }),
    legacyChecklist: plan.checklist,
    limitation: REPORT_LIMITATION,
  };
}
export function summaryText(plan: Plan, createdAt = new Date().toISOString()) {
  const data = reportData(plan, createdAt);
  return [
    "RUANG",
    "Home Care Preparation Plan",
    `Created: ${createdAt}`,
    `Preferred option: ${data.preferred ?? "Not selected"}`,
    ...(data.scenario
      ? [
          `Shared comparison room: ${data.scenario.roomWidth ?? "unknown"} × ${data.scenario.roomDepth ?? "unknown"} cm; mode ${modeText(data.scenario.mode)}; orientation ${orientationText(data.scenario.orientation)}. Individual checks below use their separately saved room inputs.`,
        ]
      : []),
    ...data.entries.flatMap((e) => {
      const m = e.measurements,
        s = e.space;
      return [
        `\n${e.equipment.name} — ${e.equipment.category}`,
        e.equipment.custom
          ? "Custom user equipment"
          : findEquipment(e.id)?.research
            ? "Supplier research catalogue entry; confirm current specifications"
            : "Legacy example equipment; supplier data unverified",
        ...(findEquipment(e.id)?.research
          ? [
              `Supplier research date: ${findEquipment(e.id)!.research!.date}`,
              `Indicative price: ${priceLabel(findEquipment(e.id)!)}; not a current quotation`,
              `Supplier-listed W × D × H (cm): ${findEquipment(e.id)!.research!.dimensions.width ?? "not confirmed"} × ${findEquipment(e.id)!.research!.dimensions.depth ?? "not confirmed"} × ${findEquipment(e.id)!.research!.dimensions.height ?? "not confirmed"}`,
              `Listed equipment weight: ${findEquipment(e.id)!.research!.weight}; maximum listed load: ${findEquipment(e.id)!.research!.maxLoadKg} kg`,
              ...findEquipment(e.id)!.research!.features,
              ...findEquipment(e.id)!.research!.notes,
              ...(findEquipment(e.id)!.research!.heightNote
                ? [findEquipment(e.id)!.research!.heightNote!]
                : []),
              ...(findEquipment(e.id)!.research!.folded
                ? [`Folded: ${findEquipment(e.id)!.research!.folded}`]
                : []),
              ...(findEquipment(e.id)!.research!.packaging
                ? [`Packaging: ${findEquipment(e.id)!.research!.packaging}`]
                : []),
            ]
          : []),
        `Physical dimensions (cm): ${m.width ?? "unknown"} × ${m.depth ?? "unknown"} × ${m.height ?? "unknown"}`,
        `Confirmation: ${m.confirmed ? "User-confirmed width/depth, not independently verified" : "Unconfirmed"}`,
        `Source: ${m.source ?? "Not supplied"}; source date: ${m.sourceDate ?? "Not supplied"}`,
        `Supplier: ${e.equipment.supplier ?? "Not supplied"}`,
        `Floor (cm): ${m.roomWidth ?? "unknown"} × ${m.roomDepth ?? "unknown"}`,
        `Footprint: ${s ? (s.footprintFits ? "Fits" : "Does not fit") : "Measurements needed"}`,
        `Extra space: ${e.optional?.allowances === "na" ? "Not applicable by user" : s?.advanced ? (s.reviewed ? (s.allowanceFits ? "Fit" : "Do not fit") : "Review required") : "Equipment only"}`,
        ...(m.allowances
          ? Object.entries(m.allowances).map(
              ([side, a]) =>
                `${sideText(side)}: ${a.value ?? "missing"} cm — ${purposeText(a.purpose)}`,
            )
          : []),
        `Required (cm): ${s ? `${s.requiredWidth} × ${s.requiredDepth}` : "Unknown"}; orientation: ${s?.orientation ?? "Unknown"}`,
        `Unused total width/depth (cm): ${s ? `${s.unusedWidth} / ${s.unusedDepth}` : "Unknown"} (not guaranteed per-side clearance)`,
        `Doorway: ${e.optional?.doorway === "na" ? "Not applicable by user" : e.door.state}`,
        `Doorway inputs (cm): opening ${e.doorway?.doorwayWidth ?? "unknown"}; transport ${e.doorway?.transportWidth ?? "unknown"}; extra ${e.doorway?.extra ?? 0}; transport arrangement ${arrangementText(e.doorway?.configuration)}; remaining total ${e.door.remaining ?? "unknown"}`,
        `Notes: ${e.equipment.notes ?? "None"}`,
        ...e.steps.map(
          (x) =>
            `[${x.state === "complete" ? "x" : x.state === "na" ? "N/A" : " "}] ${x.label} (${x.kind})`,
        ),
        `Next action: ${e.next}`,
      ];
    }),
    ...(data.legacyChecklist.length
      ? [
          "\nEarlier saved checklist answers (retained)",
          ...data.legacyChecklist,
        ]
      : []),
    ...savedAISummaryText(plan),
    "",
    data.limitation,
  ].join("\n");
}
