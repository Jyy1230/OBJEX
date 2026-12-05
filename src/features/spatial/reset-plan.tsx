"use client";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePlan } from "./use-plan";
import { resetSavedPlan } from "./store";
import { AI_KEY, AI_EVENT } from "../ai/local";
import { startFreshSession } from "./session";
import { SheetDialog } from "@/components/ui/sheet-dialog";

/**
 * Reset is destructive and cannot be undone, so the explanation, the optional
 * extras and the final confirmation all live in one focused popup (Nielsen #5
 * Error prevention, #3 User control: Cancel / Escape / backdrop all back out).
 * The reset logic itself is unchanged.
 */
export function ResetPlanAction() {
  const { plan, ready, update, warning } = usePlan();
  const router = useRouter();
  const [open, setOpen] = useState(false),
    [custom, setCustom] = useState(false),
    [ai, setAI] = useState(false),
    [error, setError] = useState("");
  function close() {
    setOpen(false);
    setCustom(false);
    setAI(false);
  }
  function reset() {
    if (!update(resetSavedPlan(plan, custom))) return;
    if (ai) {
      try {
        localStorage.removeItem(AI_KEY);
        window.dispatchEvent(new Event(AI_EVENT));
      } catch {
        setError(
          "The plan was reset, but saved AI notes could not be removed. Please retry.",
        );
        close();
        return;
      }
    }
    close();
    startFreshSession();
    router.replace("/my-plan");
  }
  return (
    <section className="plan-reset-section text-small">
      <button
        className="plan-reset-trigger"
        title="Reset saved plan"
        type="button"
        disabled={!ready}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <RotateCcw size={20} strokeWidth={1.8} aria-hidden />
        Reset saved plan
      </button>
      <SheetDialog
        open={open}
        onClose={close}
        tone="danger"
        title="Reset your saved plan?"
        description={
          <p className="reset-warning">
            <TriangleAlert size={20} aria-hidden />
            <span>This cannot be undone. Download your report first if you need it.</span>
          </p>
        }
        footer={
          <>
            <button type="button" className="secondary" onClick={close}>
              Cancel
            </button>
            <button type="button" className="danger-action" onClick={reset}>
              Reset plan
            </button>
          </>
        }
      >
        <div className="reset-lists">
          <div>
            <h3>Will be removed</h3>
            <ul>
              <li>Saved equipment selections</li>
              <li>Catalogue measurements</li>
              <li>Space and doorway checks</li>
              <li>Comparison criteria and preference</li>
              <li>Preparation checklist progress</li>
            </ul>
          </div>
          <div>
            <h3>Kept unless you tick below</h3>
            <ul>
              <li>Custom equipment and its measurements</li>
              <li>Saved AI notes and summaries (may become outdated)</li>
            </ul>
          </div>
        </div>
        <fieldset className="reset-options">
          <legend>Also delete</legend>
          <label className="reset-option">
            <input
              type="checkbox"
              checked={custom}
              onChange={(e) => setCustom(e.target.checked)}
            />
            Saved custom equipment and its measurements
          </label>
          <label className="reset-option">
            <input
              type="checkbox"
              checked={ai}
              onChange={(e) => setAI(e.target.checked)}
            />
            Saved AI observations and summaries
          </label>
        </fieldset>
      </SheetDialog>
      {(warning || error) && <p role="alert">{warning || error}</p>}
    </section>
  );
}
