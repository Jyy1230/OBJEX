"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePlan } from "./use-plan";
import {
  resumeSpaceStep,
  restoreSpaceDraft,
  spaceCheckpointKey,
  spacePath,
} from "./workflow";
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
  const [href, setHref] = useState(spacePath(id));
  useEffect(() => {
    const t = setTimeout(() => {
      let checkpoint: unknown;
      try {
        checkpoint = localStorage.getItem(spaceCheckpointKey(id));
      } catch {}
      setHref(
        spacePath(
          id,
          resumeSpaceStep(restoreSpaceDraft(id, saved), checkpoint),
        ),
      );
    }, 0);
    return () => clearTimeout(t);
  }, [id, saved]);
  return (
    <Link className={className} href={href}>
      {label}
    </Link>
  );
}

/** A multi-equipment plan resumes at My Plan so the user can choose its context. */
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
