import { assetForEquipment } from "@/features/planning/assets";
import { findEquipment } from "@/features/planning/catalogue";
import { catalogueCalibrations } from "@/features/planning/calibration";
import { contextPath } from "@/features/planning/assets";
import Link from "next/link";
import { primaryActionClass } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Upload } from "lucide-react";
import { EquipmentMeasurements } from "@/features/planning/workspace";
import {
  ProductInfo,
  modelHeightContext,
} from "@/features/planning/product-info";
import { GeneratedPreview } from "./generated-preview";
import { ModelViewer } from "@/components/three/model-viewer";
import { Disclosure } from "@/features/planning/visual-ui";
export function PreviewPage({
  task,
  equipmentId,
  sample = false,
}: {
  task?: string;
  equipmentId?: string;
  sample?: boolean;
}) {
  const product = equipmentId ? findEquipment(equipmentId) : undefined;
  const model = equipmentId ? assetForEquipment(equipmentId)?.model : undefined;
  if (product?.research && !model && !task)
    return (
      <div className="mx-auto max-w-3xl">
        <Link className="text-action mb-4" href={`/equipment/${product.id}`}>
          ← Equipment details
        </Link>
        <h1 className="text-h1 font-semibold">{product.name}</h1>
        <h2 className="mt-6 text-h2 font-semibold">3D preview unavailable</h2>
        <p className="my-4 text-small text-muted">
          A matching GLB has not been supplied. This product remains available
          for measurement-based planning, comparison and My Plan.
        </p>
        <div className="grid gap-3">
          <Link
            className="secondary"
            href={contextPath("/space-fit", product.id)}
          >
            Check your space
          </Link>
          <Link
            className="secondary"
            href={contextPath("/compare", product.id)}
          >
            Compare equipment
          </Link>
          <Link
            className="text-action"
            href={contextPath("/import", product.id)}
          >
            Import a matching model optionally
          </Link>
        </div>
      </div>
    );
  if (!model && !task && !sample)
    return (
      <section className="mx-auto max-w-3xl">
        <h1 className="text-h1 font-semibold">Visualise your equipment</h1>
        <p className="my-4">
          Choose care equipment or import your own 3D model.
        </p>
        <Link className={primaryActionClass} href="/equipment">
          Choose equipment
        </Link>
        <Link
          className="secondary mt-3"
          href={contextPath("/import", equipmentId)}
        >
          Import 3D model
        </Link>
      </section>
    );
  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/equipment"
        className="mb-3 inline-flex min-h-11 items-center gap-2 text-small text-accent"
      >
        <ArrowLeft size={17} />
        Equipment
      </Link>
      <div className="mb-5">
        <h1 className="text-h1 font-semibold">
          {task
            ? "Your 3D preview"
            : model
              ? product!.name
              : "A new perspective"}
        </h1>
        <p className="mt-2 text-small text-muted">
          {task
            ? "Explore the result, then try it in your room."
            : model
              ? "Hi3D-generated model · Visualise in your room"
              : "Sample Sheen Chair · Not care equipment"}
        </p>
      </div>
      {task ? (
        <GeneratedPreview handle={task} />
      ) : model ? (
        <ModelViewer
          src={model.src}
          alt={model.alt}
          sample={false}
          calibration={catalogueCalibrations[equipmentId!]}
          iosSrc={model.usdz}
          heightContext={
            catalogueCalibrations[equipmentId!]
              ? modelHeightContext(
                  equipmentId!,
                  catalogueCalibrations[equipmentId!].dimensions.y,
                )
              : undefined
          }
        />
      ) : (
        <ModelViewer
          src="/models/sheen-chair/SheenChair.glb"
          alt="Sheen Chair: a wooden lounge chair with a fabric seat and backrest"
        />
      )}
      {model && equipmentId && (
        <Disclosure title="Supplier research & your physical measurements">
          <ProductInfo id={equipmentId} />
          <EquipmentMeasurements id={equipmentId} />
        </Disclosure>
      )}
      <div className="preview-actions">
        <Link
          href={contextPath("/import", equipmentId)}
          className={primaryActionClass}
        >
          <Upload size={18} aria-hidden="true" />
          Import your model
        </Link>
        <Link
          href={contextPath("/space-fit", equipmentId)}
          className="secondary"
        >
          Check your space <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      {!task && !model && (
        <Disclosure title="Sample model & licence">
          <p>
            Sheen Chair © 2020 Wayfair, LLC · Eric Chadwick.{" "}
            <a className="underline" href="/models/sheen-chair/LICENSE.txt">
              CC0 1.0 Universal
            </a>
            . From the{" "}
            <a
              className="underline"
              href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenChair"
            >
              Khronos glTF Sample Assets collection
            </a>
            .{" "}
            <a className="underline" href="/models/sheen-chair/SOURCE.md">
              Source notes
            </a>
            . Not generated by RUANG or Hi3D.
          </p>
        </Disclosure>
      )}
    </div>
  );
}
