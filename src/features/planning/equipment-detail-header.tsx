"use client";
import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { usePlan } from "../spatial/use-plan";
import { saveEquipment } from "../spatial/saved-equipment";
import { removeSavedEquipment } from "../spatial/report-scope";

export function EquipmentDetailHeader({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  const { plan, ready, update, warning } = usePlan();
  const selected = plan.selected.includes(id);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <>
      <div className="equipment-detail-header mb-4">
        <h1 className="text-h1 font-semibold">{name}</h1>
        <button
          type="button"
          className={`equipment-save-star ${selected ? "is-saved" : ""}`}
          disabled={!ready}
          aria-pressed={selected}
          aria-label={`${selected ? "Remove from" : "Save to"} My Plan: ${name}`}
          title={selected ? "Remove from My Plan" : "Save to My Plan"}
          onClick={() => {
            if (selected && !window.confirm(`Remove ${name} from My Plan?`))
              return;
            if (
              update(
                selected
                  ? removeSavedEquipment(plan, id)
                  : saveEquipment(plan, id),
              )
            )
              setNotice(selected ? "Removed from My Plan" : "Saved to My Plan");
          }}
        >
          <Star
            size={22}
            strokeWidth={1.8}
            fill={selected ? "currentColor" : "none"}
            aria-hidden
          />
          {/* Visible text: icon-only stars rely on recall (Nielsen #6). */}
          <span aria-hidden="true">{selected ? "Saved" : "Save"}</span>
        </button>
      </div>
      {notice && (
        <p role="status" className="equipment-save-toast">
          {notice}
        </p>
      )}
      {warning && (
        <p role="alert" className="text-small text-error">
          {warning}
        </p>
      )}
    </>
  );
}
