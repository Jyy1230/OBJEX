"use client";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Upload, Ruler, Plus, ArrowLeftRight } from "lucide-react";
import { usePlan } from "../spatial/use-plan";
import { resolveEquipment } from "../spatial/store";
import { contextPath } from "./assets";
import { savedPlanPath } from "../spatial/session";
import { primaryActionClass } from "@/components/ui/button";
import { Catalogue } from "./workspace";
import {
  EquipmentChooser,
  EquipmentToolNavigation,
  type EquipmentTool,
} from "./equipment-tool-controls";
export function EquipmentToolPage() {
  const q = useSearchParams(),
    router = useRouter(),
    { plan } = usePlan();
  const value = q.get("tool"),
    tool: EquipmentTool =
      value === "visualise" || value === "check" ? value : "discover";
  const id = q.get("equipment") ?? "",
    item = resolveEquipment(plan, id);
  return (
    <>
      <EquipmentToolNavigation active={tool} equipmentId={item?.id} />
      {tool === "discover" ? (
        <Catalogue />
      ) : tool === "visualise" ? (
        <>
          <h1 className="text-h1 font-semibold">Visualise your equipment</h1>
          <div className="equipment-tool-options">
            <div>
              <h2 className="text-h3 font-semibold mb-3">Choose equipment</h2>
              <EquipmentChooser
                purpose="visualise"
                initialId={id}
                onChoose={(next) =>
                  router.replace(
                    `/equipment?tool=visualise&equipment=${encodeURIComponent(next)}`,
                    { scroll: false },
                  )
                }
              />
            </div>
            <section className="panel">
              <h2 className="text-h3 font-semibold">
                Upload your own 3D model
              </h2>
              <p className="text-small text-muted">
                No catalogue product required.
              </p>
              <Link className={primaryActionClass} href="/import">
                <Upload size={20} aria-hidden />
                Upload GLB
              </Link>
              <Link className="text-action" href="/equipment/custom?new=true">
                Add your own equipment measurements
              </Link>
              <p className="text-caption text-muted">
                Files are temporary. Leaving or reloading the import page
                requires selecting the GLB again. AR availability depends on
                your device.
              </p>
            </section>
          </div>
        </>
      ) : (
        <>
          <h1 className="text-h1 font-semibold">Check your space</h1>
          <p className="my-3 text-small text-muted">
            Plan with measurements. No 3D model or AR required.
          </p>
          <div className="equipment-tool-actions">
            <Link
              className={primaryActionClass}
              href={
                item
                  ? plan.selected.includes(id)
                    ? savedPlanPath(contextPath("/space-fit", id))
                    : contextPath("/space-fit", id)
                  : "/space-fit"
              }
            >
              <Ruler size={21} aria-hidden />
              Check equipment fit
            </Link>
            <Link
              className="secondary"
              href={contextPath("/compare", item?.id)}
            >
              <ArrowLeftRight size={21} aria-hidden />
              Compare equipment
            </Link>
            <Link className="secondary" href="/equipment/custom?new=true">
              <Plus size={21} aria-hidden />
              Use your own equipment
            </Link>
          </div>
        </>
      )}
    </>
  );
}
