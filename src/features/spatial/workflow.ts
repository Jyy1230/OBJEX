import { readSession } from "./session";
import { catalogueMeasurements } from "../planning/default-measurements";
import type { SpatialMeasurements } from "./types";
import { measurementError } from "./footprint";

import { contextPath } from "../planning/assets";
export const spaceSteps = ["equipment", "room", "results"] as const;
export type SpaceStep = (typeof spaceSteps)[number];
export type PlanningView = "result" | "summary" | "insights" | "layouts";
export function parseSpaceStep(v: string | null): SpaceStep {
  if (v === "access") return "room";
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
export function stepError(
  step: SpaceStep,
  m: SpatialMeasurements,
): string | undefined {
  return step === "results" ? undefined : measurementError(m, step === "room");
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
  if (checkpoint === "access") checkpoint = "room";
  const target =
    typeof checkpoint === "string" &&
    spaceSteps.includes(checkpoint as SpaceStep)
      ? (checkpoint as SpaceStep)
      : !measurementError(m, true)
        ? "results"
        : "equipment";
  for (const prior of spaceSteps.slice(0, spaceSteps.indexOf(target)))
    if (stepError(prior, m)) return prior;
  return target;
}
