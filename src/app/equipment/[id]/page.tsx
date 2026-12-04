import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Scan, Upload } from "lucide-react";
import { notFound } from "next/navigation";
import {
  equipment,
  legacyEquipment,
  findEquipment,
} from "@/features/planning/catalogue";
import {
  EquipmentActions,
  EquipmentMeasurements,
} from "@/features/planning/workspace";
import { Disclosure } from "@/features/planning/visual-ui";
import { ProductInfo } from "@/features/planning/product-info";
import { catalogueCalibrations } from "@/features/planning/calibration";
import { ModelViewer } from "@/components/three/model-viewer";
import { assetForEquipment, contextPath } from "@/features/planning/assets";
export function generateStaticParams() {
  return [...equipment, ...legacyEquipment].map(({ id }) => ({ id }));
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
      <div className="detail-title mb-4">
        <p className="text-caption text-muted">
          {item.research
            ? `${item.id.toUpperCase()} · Supplier research`
            : "Legacy example planning item"}{" "}
          · {item.category}
        </p>
        <h1 className="text-h1 font-semibold">{item.name}</h1>
      </div>
      <div className="equipment-detail grid items-start gap-6 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-[24px]">
          {asset.model ? (
            <ModelViewer
              src={asset.model.src}
              alt={asset.model.alt}
              sample={false}
              calibration={catalogueCalibrations[item.id]}
              iosSrc={asset.model.usdz}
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
          <ProductInfo id={item.id} compact />
          <EquipmentMeasurements id={item.id} />
          <EquipmentActions id={item.id} />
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
                planning and comparison remain available. Import a matching GLB
                optionally.
              </p>
            </>
          )}
          <Disclosure title="Specifications & source">
            <p>{item.description}</p>
            <ProductInfo id={item.id} />
          </Disclosure>
          <Disclosure title="3D preview & accuracy">
            <p>
              {asset.model
                ? "Hi3D-generated catalogue model with configured, fixed AR scale. Numerical geometry matching is not independent physical verification."
                : "A matching GLB is not supplied. Arbitrary imports remain uncalibrated visual previews."}
            </p>
            <Link
              href={asset.model ? contextPath("/preview", item.id) : "/preview"}
              className="inline-flex min-h-11 items-center gap-2 font-medium text-accent"
            >
              <Scan size={16} />
              {asset.model
                ? "Explore 3D model"
                : "Open separate sample chair viewer"}
            </Link>
          </Disclosure>
        </div>
      </div>
    </>
  );
}
