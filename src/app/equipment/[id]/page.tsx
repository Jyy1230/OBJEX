import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Upload } from "lucide-react";
import { notFound } from "next/navigation";
import {
  equipment,
  legacyEquipment,
  retiredEquipment,
  findEquipment,
} from "@/features/planning/catalogue";
import {
  EquipmentActions,
  EquipmentMeasurements,
} from "@/features/planning/workspace";
import { EquipmentDetailHeader } from "@/features/planning/equipment-detail-header";
import { Disclosure } from "@/features/planning/visual-ui";
import {
  ProductInfo,
  modelHeightContext,
} from "@/features/planning/product-info";
import { catalogueCalibrations } from "@/features/planning/calibration";
import { ModelViewer } from "@/components/three/model-viewer";
import { assetForEquipment, contextPath } from "@/features/planning/assets";
export function generateStaticParams() {
  return [...equipment, ...retiredEquipment, ...legacyEquipment].map(
    ({ id }) => ({ id }),
  );
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const item = findEquipment((await params).id);
  return { title: item?.name ?? "Equipment" };
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const item = findEquipment((await params).id);
  if (!item) notFound();
  const asset = assetForEquipment(item.id)!;
  return (
    <>
      <Link
        href="/equipment"
        className="mb-3 inline-flex min-h-11 items-center gap-2 text-small text-accent"
      >
        <ArrowLeft size={18} />
        Equipment
      </Link>
      <EquipmentDetailHeader id={item.id} name={item.name} />
      <div className="equipment-detail grid items-start gap-6 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-[24px]">
          {asset.model ? (
            <ModelViewer
              src={asset.model.src}
              alt={asset.model.alt}
              sample={false}
              showDimensions={false}
              calibration={catalogueCalibrations[item.id]}
              iosSrc={asset.model.usdz}
              heightContext={
                catalogueCalibrations[item.id]
                  ? modelHeightContext(
                      item.id,
                      catalogueCalibrations[item.id].dimensions.y,
                    )
                  : undefined
              }
            />
          ) : (
            <>
              <Image
                src={asset.illustration}
                width={640}
                height={640}
                sizes="(min-width:768px) 45vw, 100vw"
                priority
                alt={`${item.category} category illustration — not this product`}
                className="equipment-art max-h-80 md:max-h-none"
              />
              <span className="absolute bottom-3 left-3">
                <span className="rounded-control bg-background/90 px-2 py-1 text-caption text-muted">
                  Category illustration · Not product photography
                </span>
              </span>
            </>
          )}
        </div>
        <div>
          <ProductInfo id={item.id} compact supplierAction={false} />
          <EquipmentMeasurements id={item.id} />
          <EquipmentActions id={item.id} />
          <Disclosure title="Specifications">
            {!asset.model && (
              <>
                <Link
                  className={"secondary w-full mt-3"}
                  href={contextPath("/import", item.id)}
                >
                  <Upload size={18} />
                  Import matching model
                </Link>
                <p className="mt-2 text-caption text-muted">
                  3D preview unavailable for this product. Measurement-based
                  planning and comparison remain available. Import a matching
                  GLB optionally.
                </p>
              </>
            )}
            <ProductInfo
              id={item.id}
              specificationsOnly
              supplierAction={false}
            />
          </Disclosure>
        </div>
      </div>
    </>
  );
}
