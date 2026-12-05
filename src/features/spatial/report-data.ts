import { findEquipment, priceLabel } from "../planning/catalogue";
import { savedAISummaryText } from "../ai/local";
import { equipmentReportPlan } from "./report-scope";
import type { Plan } from "./types";
import { readiness } from "./readiness";
import { emptyPlan, resolveEquipment } from "./store";
import { assetForEquipment } from "../planning/assets";
import { checkedFootprint, basis, spaceSentence } from "./footprint";
export const REPORT_LIMITATION =
  "Based on your dimensions. Confirm suitability with your supplier or care team.";
export function reportData(
  sourcePlan: Plan,
  createdAt: string,
  equipmentId?: string,
) {
  const id =
    equipmentId ??
    (sourcePlan.selected.length === 1 ? sourcePlan.selected[0] : undefined);
  const scoped = equipmentReportPlan(sourcePlan, id),
    plan = scoped ?? emptyPlan();
  return {
    title:
      scoped && id && resolveEquipment(plan, id)
        ? `RUANG — ${resolveEquipment(plan, id)!.name} report`
        : "Choose equipment for your report",
    createdAt,
    scenario: plan.scenario,
    preferred: plan.preferred
      ? resolveEquipment(plan, plan.preferred)?.name
      : undefined,
    entries: plan.selected
      .filter((id) => resolveEquipment(plan, id))
      .map((id) => ({
        ...readiness(plan, id),
        next: checkedFootprint(plan.measurements[id])?.footprintFits
          ? "Review this result with your supplier."
          : readiness(plan, id).next,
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
export function summaryText(
  sourcePlan: Plan,
  createdAt = new Date().toISOString(),
  equipmentId?: string,
) {
  const id =
    equipmentId ??
    (sourcePlan.selected.length === 1 ? sourcePlan.selected[0] : undefined);
  const plan = equipmentReportPlan(sourcePlan, id);
  if (!plan) return "Choose one saved equipment item for your report.";
  const data = reportData(plan, createdAt, id);
  return [
    data.title,
    `Created: ${createdAt}`,
    `Preferred option: ${data.preferred ?? "Not selected"}`,
    ...data.entries.flatMap((e) => {
      const m = e.measurements,
        research = findEquipment(e.id)?.research;
      return [
        `\n${e.equipment.name} — ${e.status}`,
        `Equipment width × length: ${m.width ?? "Not available"} × ${m.depth ?? "Not available"} cm`,
        ...(typeof m.height === "number"
          ? [`Equipment height: ${m.height} cm`]
          : []),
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
    REPORT_LIMITATION,
  ].join("\n");
}
