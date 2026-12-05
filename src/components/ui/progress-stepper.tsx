import { Check } from "lucide-react";
export type ProgressState = "complete" | "current" | "upcoming";
/** Workflow progress only; saved data and global navigation are separate concerns. */
export function ProgressStepper({
  label,
  steps,
  onChange,
}: {
  label: string;
  steps: { id: string; label: string; state: ProgressState }[];
  onChange: (id: string) => void;
}) {
  return (
    <nav className="progress-stepper" aria-label={label}>
      <ol>
        {steps.map((step, i) => (
          <li key={step.id} data-state={step.state}>
            <button
              type="button"
              disabled={step.state === "upcoming"}
              aria-current={step.state === "current" ? "step" : undefined}
              onClick={() => onChange(step.id)}
            >
              <span className="progress-step-dot" aria-hidden>
                {step.state === "complete" ? <Check size={14} /> : i + 1}
              </span>
              <span>
                {step.label}
                <span className="sr-only">
                  {" "}
                  ·{" "}
                  {step.state === "complete"
                    ? "Completed"
                    : step.state === "current"
                      ? "Current"
                      : "Upcoming"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
