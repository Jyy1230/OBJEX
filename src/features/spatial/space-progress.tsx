import { Check } from "lucide-react";
import { spaceSteps, stepError, type SpaceStep } from "./workflow";
import type { SpatialMeasurements } from "./types";
export function SpaceProgress({
  step,
  m,
  onChange,
}: {
  step: SpaceStep;
  m: SpatialMeasurements;
  onChange: (s: SpaceStep) => void;
}) {
  const current = spaceSteps.indexOf(step);
  return (
    <nav className="space-step-progress" aria-label="Space check steps">
      <ol>
        {spaceSteps.map((s, i) => {
          const complete = i < 3 && !stepError(s, m);
          return (
            <li key={s}>
              <button
                type="button"
                aria-current={s === step ? "step" : undefined}
                onClick={() => onChange(s)}
              >
                <span
                  className={`step-dot ${complete ? "step-complete" : ""} ${i === current ? "step-current" : ""}`}
                >
                  {complete && s !== step ? (
                    <Check size={14} aria-hidden />
                  ) : null}
                </span>
                <span>{["Equipment", "Room", "Access", "Results"][i]}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
