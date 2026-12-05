import { savedPlanPath } from "./session";
import Link from "next/link";
import { DoorOpen, AlertTriangle, CheckCircle2 } from "lucide-react";
import { checkDoorway } from "./engine";
import type { DoorwayInput } from "./types";
import { contextPath } from "../planning/assets";
/** Displays a separately saved doorway result. Floor rotation never changes it. */
export function SavedDoorwaySummary({
  input,
  id,
  notApplicable = false,
  action = true,
}: {
  input?: DoorwayInput;
  id: string;
  notApplicable?: boolean;
  action?: boolean;
}) {
  const r = checkDoorway(input),
    Icon =
      r.remaining !== null && r.remaining > 0 ? CheckCircle2 : AlertTriangle;
  return (
    <section
      className={`doorway-result ${r.remaining !== null && r.remaining < 0 && !notApplicable ? "doorway-attention" : ""}`}
      aria-label="Saved doorway result"
    >
      <p className="text-caption text-muted">Saved doorway check</p>
      {notApplicable ? (
        <h3 className="font-semibold">Not applicable by you</h3>
      ) : r.remaining !== null ? (
        <>
          <h3 className="result-value">
            <Icon size={23} aria-hidden />
            {r.remaining < 0
              ? `${Number((-r.remaining).toFixed(2))} cm too narrow`
              : r.remaining === 0
                ? "No spare width"
                : `${Number(r.remaining.toFixed(2))} cm spare width`}
          </h3>
          <p className="text-small">
            Doorway: {input?.doorwayWidth} cm · Transport:{" "}
            {input?.transportWidth} cm
          </p>
          <p className="text-caption text-muted">
            Extra space for handling: {input?.extra ?? 0} cm · Straight-width check only
          </p>
        </>
      ) : (
        <h3 className="flex items-center gap-2 font-semibold">
          <DoorOpen size={22} aria-hidden />
          Check your delivery setup
        </h3>
      )}
      {action && (
        <Link
          href={savedPlanPath(contextPath("/doorway", id))}
          className="text-action mt-1"
        >
          {r.remaining === null ? "Check doorway" : "Review delivery setup"} →
        </Link>
      )}
    </section>
  );
}
