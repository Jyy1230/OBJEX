import { findEquipment, priceLabel } from "../planning/catalogue";
import { savedAISummaryText } from "../ai/local";
import type { Plan } from "./types";
import { readiness } from "./readiness";
import { resolveEquipment } from "./store";
import { assetForEquipment } from "../planning/assets";
import { basis, spaceSentence } from "./footprint";
export const REPORT_LIMITATION =
  "Based on your dimensions. Confirm suitability with your supplier or care team. This is a rectangular footprint check, not a safety or accessibility assessment.";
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
      .map((id) => ({
        ...readiness(plan, id),
        id,
        equipment: resolveEquipment(plan, id)!,
        measurements: plan.measurements[id] ?? {},
        doorway: plan.doorways[id],
        optional: plan.optional[id],
        image:
          resolveEquipment(plan, id)!.referenceImage ??
          assetForEquipment(id)?.illustration,
      })),
    legacyChecklist: plan.checklist,
    limitation: REPORT_LIMITATION,
  };
}
export function summaryText(plan: Plan, createdAt = new Date().toISOString()) {
  const data = reportData(plan, createdAt);
  return [
    "RUANG — Home Care Preparation Plan",
    `Created: ${createdAt}`,
    `Preferred option: ${data.preferred ?? "Not selected"}`,
    ...data.entries.flatMap((e) => {
      const m = e.measurements,
        research = findEquipment(e.id)?.research;
      return [
        `\n${e.equipment.name} — ${e.status}`,
        `Equipment width × length: ${m.width ?? "Not available"} × ${m.depth ?? "Not available"} cm`,
        `Room width × length: ${m.roomWidth ?? "Not available"} × ${m.roomDepth ?? "Not available"} cm`,
        e.space
          ? spaceSentence(e.space)
          : "A new footprint check is needed. Historical planning records are retained.",
        basis(m),
        `Source: ${m.source ?? "Not supplied"}; date: ${m.sourceDate ?? "Not supplied"}`,
        `Supplier: ${e.equipment.supplier ?? "Not available"}`,
        ...(research
          ? [
              `Indicative price: ${priceLabel(findEquipment(e.id)!)}; confirm a current quotation`,
              `Supplier source: ${research.source}`,
            ]
          : []),
        `Next step: ${e.next}`,
      ];
    }),
    ...savedAISummaryText(plan),
    "Confirm delivery and assembly requirements with your supplier.",
    REPORT_LIMITATION,
  ].join("\n");
}
