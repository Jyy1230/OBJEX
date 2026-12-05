import { ProgressStepper } from "@/components/ui/progress-stepper";
import { spaceSteps, spaceProgressStates, type SpaceStep } from "./workflow";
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
  const states = spaceProgressStates(step, m);
  return (
    <ProgressStepper
      label="Space check steps"
      steps={spaceSteps.map((id, i) => ({
        id,
        label: ["Equipment", "Room", "Extra space", "Results"][i],
        state: states[i],
      }))}
      onChange={(id) => onChange(id as SpaceStep)}
    />
  );
}
