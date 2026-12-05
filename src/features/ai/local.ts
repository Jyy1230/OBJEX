import { planningFacts, missingInformation } from "../spatial/planning-facts";
import { validateAIOutput } from "./validation";
import { validId } from "../spatial/store";
import { equipmentReportPlan } from "../spatial/report-scope";
import type { Plan } from "../spatial/types";
import { publicPlan, stable, outputs, type AIResults } from "./contracts";
export const AI_KEY = "ruang:ai:v1",
  AI_EVENT = "ruang-ai-updated";
export type EquipmentSummary = {
  fingerprint: string;
  data: AIResults["summarise-report"];
  model: string;
  createdAt: string;
};
export type AIState = {
  summaries?: Record<string, EquipmentSummary>;
  observations: Record<string, { items: string[]; confirmedAt: string }>;
  summary?: {
    fingerprint: string;
    data: AIResults["summarise-report"];
    model: string;
    createdAt: string;
  };
};
export const emptyAI = (): AIState => ({ observations: {} });
export function readAI(): AIState {
  try {
    const raw = JSON.parse(localStorage.getItem(AI_KEY) ?? "null");
    const state = emptyAI();
    if (!raw || typeof raw !== "object") return state;
    if (raw.observations && typeof raw.observations === "object")
      for (const [id, value] of Object.entries(raw.observations)) {
        const v = value as { items?: unknown; confirmedAt?: unknown };
        if (Array.isArray(v?.items) && typeof v.confirmedAt === "string")
          state.observations[id] = {
            items: v.items
              .filter(
                (s): s is string => typeof s === "string" && s.length <= 450,
              )
              .slice(0, 12),
            confirmedAt: v.confirmedAt,
          };
      }
    if (raw.summaries && typeof raw.summaries === "object") {
      state.summaries = {};
      for (const [id, value] of Object.entries(raw.summaries)) {
        if (!validId(id)) continue;
        const v = value as EquipmentSummary;
        if (
          v &&
          typeof v.fingerprint === "string" &&
          typeof v.createdAt === "string" &&
          typeof v.model === "string"
        ) {
          const data = outputs["summarise-report"].safeParse(v.data);
          if (data.success) {
            try {
              state.summaries[id] = {
                ...v,
                data: validateAIOutput("summarise-report", data.data),
              };
            } catch {
              /* Invalid records do not hide other equipment summaries. */
            }
          }
        }
      }
    }
    const summary = raw.summary;
    if (
      summary &&
      typeof summary.fingerprint === "string" &&
      typeof summary.createdAt === "string" &&
      typeof summary.model === "string"
    ) {
      const data = outputs["summarise-report"].safeParse(summary.data);
      if (data.success) state.summary = { ...summary, data: data.data };
    }
    return state;
  } catch {
    return emptyAI();
  }
}
export function saveAI(next: AIState) {
  const text = JSON.stringify(next);
  if (text.length > 200000)
    throw new Error("AI notes are too large. Remove older notes.");
  try {
    localStorage.setItem(AI_KEY, text);
    window.dispatchEvent(new Event(AI_EVENT));
  } catch {
    throw new Error(
      "AI notes could not be saved. Browser storage may be full. Your existing plan is unchanged.",
    );
  }
}
export function confirmedObservations(plan: Plan, state: AIState) {
  return plan.selected
    .flatMap((id) =>
      (state.observations[id]?.items ?? []).map((s) => `${id}: ${s}`),
    )
    .slice(0, 12);
}
export function reportFingerprint(plan: Plan, state: AIState) {
  return stable({
    scope: "footprint-mvp-v1",
    policy: "recorded-facts-v2",
    plan: publicPlan(plan, plan.selected),
    observations: confirmedObservations(plan, state),
  });
}
export function equipmentFingerprint(plan: Plan, state: AIState, id: string) {
  const scoped = equipmentReportPlan(plan, id);
  return stable({
    scope: "individual-equipment-v1",
    plan: scoped ? publicPlan(scoped, [id]) : null,
    observations: scoped ? confirmedObservations(scoped, state) : [],
  });
}
export function savedAISummaryText(plan: Plan) {
  try {
    const state = readAI(),
      id = plan.selected.length === 1 ? plan.selected[0] : undefined,
      s = id ? state.summaries?.[id] : undefined;
    if (!s) return [];
    const stale = s.fingerprint !== equipmentFingerprint(plan, state, id!);
    return [
      "\nAI-assisted preparation summary",
      `Created: ${s.createdAt}; ${stale ? "OUTDATED — underlying plan changed. Review or generate again." : "Based on the saved plan at generation time."}`,
      ...Object.entries(
        stale
          ? {}
          : {
              ...validateAIOutput("summarise-report", s.data),
              missing: missingInformation(planningFacts(plan)),
            },
      ).flatMap(([key, value]) => [
        key,
        ...(Array.isArray(value) ? value : [value]),
      ]),
      "AI suggestions need review. Not a clinical, accessibility or delivery assessment.",
    ];
  } catch {
    return [];
  }
}
