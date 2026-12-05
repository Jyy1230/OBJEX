"use client";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePlan } from "./use-plan";
import { resetSavedPlan } from "./store";
import { AI_KEY, AI_EVENT } from "../ai/local";
import { startFreshSession } from "./session";
export function ResetPlanAction() {
  const { plan, ready, update, warning } = usePlan();
  const router = useRouter();
  const [open, setOpen] = useState(false),
    [custom, setCustom] = useState(false),
    [ai, setAI] = useState(false),
    [error, setError] = useState("");
  return (
    <section className="plan-reset-section text-small">
      <button
        className="plan-reset-trigger"
        title="Reset saved plan"
        type="button"
        disabled={!ready}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <RotateCcw size={20} strokeWidth={1.8} aria-hidden />
        Reset saved plan
      </button>
      {open && (
        <div className="panel mt-3 space-y-3">
          <p>
            This removes saved equipment selections, catalogue measurements,
            space and doorway checks, comparison criteria, preference and
            preparation checklist progress. Download your report first if
            needed.
          </p>
          <p>
            Custom equipment definitions and their measurements, and saved AI
            notes/summaries, are kept unless you select them below. Kept AI
            summaries may become outdated.
          </p>
          <label className="flex min-h-12 items-start gap-3">
            <input
              type="checkbox"
              checked={custom}
              onChange={(e) => setCustom(e.target.checked)}
            />
            Also delete saved custom equipment and its measurements
          </label>
          <label className="flex min-h-12 items-start gap-3">
            <input
              type="checkbox"
              checked={ai}
              onChange={(e) => setAI(e.target.checked)}
            />
            Also delete saved AI observations and summaries
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                if (
                  !window.confirm(
                    `Reset your saved planning information? ${custom ? "Custom equipment will also be deleted." : "Custom equipment and its measurements will be kept."} ${ai ? "Saved AI notes and summaries will also be deleted." : "Saved AI notes and summaries will be kept."} This cannot be undone.`,
                  )
                )
                  return;
                if (!update(resetSavedPlan(plan, custom))) return;
                if (ai) {
                  try {
                    localStorage.removeItem(AI_KEY);
                    window.dispatchEvent(new Event(AI_EVENT));
                  } catch {
                    setError(
                      "The plan was reset, but saved AI notes could not be removed. Please retry.",
                    );
                    return;
                  }
                }
                startFreshSession();
                router.replace("/my-plan");
              }}
            >
              Confirm reset saved plan
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {(warning || error) && <p role="alert">{warning || error}</p>}
    </section>
  );
}
