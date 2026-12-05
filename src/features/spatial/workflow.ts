import { readSession } from "./session";
import { catalogueMeasurements } from "../planning/default-measurements";
import type { SpatialMeasurements } from "./types";
import { sides } from "./types";
import { safePlanning } from "./engine";
import { contextPath } from "../planning/assets";
export const spaceSteps = ["equipment", "room", "access", "results"] as const;
export type SpaceStep = (typeof spaceSteps)[number];
export type PlanningView = "result" | "summary" | "insights" | "layouts";
export function parseSpaceStep(v: string | null): SpaceStep {
  return spaceSteps.includes(v as SpaceStep) ? (v as SpaceStep) : "equipment";
}
export function parsePlanningView(v: string | null): PlanningView {
  return ["summary", "insights", "layouts"].includes(v ?? "")
    ? (v as PlanningView)
    : "result";
}
export function spacePath(
  id: string,
  step: SpaceStep = "equipment",
  view: PlanningView = "result",
) {
  const base = contextPath("/space-fit", id);
  return `${base}${base.includes("?") ? "&" : "?"}step=${step}${view === "result" ? "" : `&view=${view}`}`;
}
const positive = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n > 0 && n <= 10000;
export function stepError(
  step: SpaceStep,
  m: SpatialMeasurements,
): string | undefined {
  if (step === "equipment") {
    if (!positive(m.width) || !positive(m.depth))
      return "Enter equipment width and depth in cm, greater than 0 and up to 10,000.";
    if (m.height !== undefined && !positive(m.height))
      return "Enter a valid optional physical height.";
    if (m.confirmed !== true)
      return "Confirm the physical equipment width and depth before continuing.";
  }
  if (step === "room" && (!positive(m.roomWidth) || !positive(m.roomDepth)))
    return "Enter the clear room width and depth in cm, greater than 0 and up to 10,000.";
  if (step === "access") {
    if (m.mode === "advanced") {
      if (
        sides.some(
          (s) =>
            typeof m.allowances?.[s]?.value !== "number" ||
            !Number.isFinite(m.allowances[s].value) ||
            m.allowances[s].value! < 0 ||
            m.allowances[s].value! > 10000,
        )
      )
        return "Enter extra space on all four sides from 0 to 10,000 cm. Enter 0 only where you choose not to include extra space.";
      if (m.allowancesConfirmed !== true)
        return "Review and confirm the extra space on all four sides before saving.";
    }
    if (!safePlanning(m))
      return "Review the equipment, room measurements and orientation before saving.";
  }
}
export function restoreSpaceDraft(
  id: string,
  saved: SpatialMeasurements,
  resume = false,
): SpatialMeasurements {
  return (
    (!resume
      ? readSession<SpatialMeasurements>(`ruang:fit-draft:v1:${id}`)
      : undefined) ?? {
      mode: "basic",
      orientation: "auto",
      ...catalogueMeasurements(id, resume ? saved : {}),
    }
  );
}

export const displayCm = (n: number) => Number(n.toFixed(2));

/** Only a valid sequential prefix before the current step is completed. */
export function spaceProgressStates(
  step: SpaceStep,
  m: SpatialMeasurements,
): ("complete" | "current" | "upcoming")[] {
  const current = spaceSteps.indexOf(step);
  let validPrefix = true;
  return spaceSteps.map((s, i) => {
    validPrefix = validPrefix && !stepError(s, m);
    return i === current
      ? "current"
      : i < current && validPrefix
        ? "complete"
        : "upcoming";
  });
}
export const spaceCheckpointKey = (id: string) =>
  `ruang:space-checkpoint:v1:${id}`;
/** Resume uses only this equipment's checkpoint and clamps to invalid prerequisites. */
export function resumeSpaceStep(
  m: SpatialMeasurements,
  checkpoint: unknown,
): SpaceStep {
  const target =
    typeof checkpoint === "string" &&
    spaceSteps.includes(checkpoint as SpaceStep)
      ? (checkpoint as SpaceStep)
      : !stepError("access", m)
        ? "results"
        : "equipment";
  for (const prior of spaceSteps.slice(0, spaceSteps.indexOf(target)))
    if (stepError(prior, m)) return prior;
  return target;
}
