"use client";
import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { useConfirm } from "@/components/ui/confirm-dialog";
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
  const [confirm, confirmDialog] = useConfirm();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <>
      {confirmDialog}
      <div className="equipment-detail-header mb-4">
        <h1 className="text-h1 font-semibold">{name}</h1>
        <button
          type="button"
          className={`equipment-save-star ${selected ? "is-saved" : ""}`}
          disabled={!ready}
          aria-pressed={selected}
          aria-label={`${selected ? "Saved to" : "Save to"} My Plan: ${name}`}
          title={selected ? "Saved. Select to remove from My Plan" : "Save to My Plan"}
          onClick={async () => {
            if (
              selected &&
              !(await confirm({
                title: `Remove ${name}?`,
                message:
                  "It will be taken off My Plan. Your other equipment stays as it is.",
                confirmLabel: "Remove",
              }))
            )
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
          <Bookmark
            size={22}
            strokeWidth={1.8}
            fill={selected ? "currentColor" : "none"}
            aria-hidden
          />
          {/* Bookmark is the widely recognised "save for later" symbol (Jakob's law); text removes any doubt. */}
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
