"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Box, Download, Upload } from "lucide-react";
import { GlbUpload } from "../create/glb-upload";
import { ARPreparation } from "../planning/ar-preparation";
import { EquipmentMeasurements } from "../planning/workspace";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Disclosure } from "../planning/visual-ui";
import { chairSample, contextPath } from "../planning/assets";
import { usePlan } from "./use-plan";
import { resolveEquipment } from "./store";
export function ImportWorkspace({ equipmentId }: { equipmentId?: string }) {
  const { plan, ready } = usePlan();
  if (!ready) return <p role="status">Loading import workspace…</p>;
  const item = equipmentId ? resolveEquipment(plan, equipmentId) : undefined;
  if (equipmentId && !item)
    return (
      <>
        <h1 className="text-h1 font-semibold">
          Equipment not found on this device
        </h1>
        <Link className="secondary mt-4" href="/import">
          Import without saved equipment context
        </Link>
      </>
    );
  return (
    <div className="import-workspace mx-auto max-w-3xl">
      <Link
        href={
          item?.custom
            ? contextPath("/equipment/custom", item.id)
            : item
              ? `/equipment/${item.id}`
              : "/equipment"
        }
        className="mb-3 inline-flex min-h-11 items-center gap-2 text-small text-accent"
      >
        <ArrowLeft size={17} />
        {item?.name ?? "Equipment"}
      </Link>
      <h1 className="text-h1 font-semibold">Bring it into view</h1>
      {item ? (
        <div className="selected-equipment-row my-4">
          <EquipmentThumbnail
            id={item.id}
            image={item.referenceImage}
            name={item.name}
            className="h-14 w-14"
          />
          <div>
            <p className="text-caption text-muted">Selected equipment</p>
            <p className="font-semibold">{item.name}</p>
          </div>
        </div>
      ) : (
        <p className="my-3 text-small text-muted">
          Import your GLB for a visual preview at home.
        </p>
      )}
      <div id="model-import" className="my-4">
        <GlbUpload
          key={item?.id ?? "custom"}
          equipmentId={item?.id}
          showNext={false}
        />
      </div>
      <section className="import-guide" aria-labelledby="import-guide-title">
        <h2 id="import-guide-title" className="text-small font-semibold">
          How to import
        </h2>
        <ol className="import-process">
          {[
            { Icon: Box, text: "Generate on Hi3D" },
            { Icon: Download, text: "Download GLB" },
            { Icon: Upload, text: "Import to RUANG" },
          ].map(({ Icon, text }, index) => (
            <li key={text}>
              <span className="import-step-number">
                <span className="sr-only">Step </span>
                {index + 1}
              </span>
              <Icon size={21} aria-hidden="true" />
              <span>{text}</span>
              {index < 2 && (
                <ArrowRight
                  className="import-step-connector"
                  size={14}
                  aria-hidden="true"
                />
              )}
            </li>
          ))}
        </ol>
      </section>
      {item && <EquipmentMeasurements id={item.id} />}
      <ARPreparation />
      <Link
        href={contextPath("/space-fit", item?.id)}
        className="secondary w-full mt-4"
      >
        Continue to space check →
      </Link>
      <Link
        href={contextPath("/space-fit", item?.id)}
        className="text-action mx-auto mt-1 justify-center"
      >
        Skip for now
      </Link>
      <Disclosure title="Separate sample viewer">
        <p>
          The sample chair is a viewer test asset, not a matching care-equipment
          model.
        </p>
        <Link href={contextPath("/preview", item?.id)} className="text-action">
          Try {chairSample.name}
        </Link>
      </Disclosure>
    </div>
  );
}
