"use client";
import Link from "next/link";
import { savedPlanPath } from "./session";
import { usePlan } from "./use-plan";
import { resumeSpaceStep, spacePath } from "./workflow";
import type { SpatialMeasurements } from "./types";
export function ResumeSpaceCheck({
  id,
  saved,
  label = "Resume space check",
  className = "secondary mt-3",
}: {
  id: string;
  saved: SpatialMeasurements;
  label?: string;
  className?: string;
}) {
  const href = savedPlanPath(spacePath(id, resumeSpaceStep(saved, undefined)));
  return (
    <Link className={className} href={href}>
      {label}
    </Link>
  );
}
/** A multi-equipment plan resumes at My Plan so the user chooses its saved context. */
export function ResumePlanAction() {
  const { plan, ready } = usePlan();
  const id = ready && plan.selected.length === 1 ? plan.selected[0] : undefined;
  return id ? (
    <ResumeSpaceCheck
      id={id}
      saved={plan.measurements[id] ?? {}}
      label="Resume plan"
      className="secondary hero-resume"
    />
  ) : (
    <Link href="/my-plan" className="secondary hero-resume">
      Resume plan
    </Link>
  );
}
