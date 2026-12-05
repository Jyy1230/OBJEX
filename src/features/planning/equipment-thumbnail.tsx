"use client";
import Image from "next/image";
import { Box } from "lucide-react";
import { useState } from "react";
import { assetForEquipment, equipmentContext } from "./assets";
export function EquipmentThumbnail({
  id,
  className = "h-20 w-20",
  image,
  name,
  sizes = "100px",
}: {
  id: string;
  className?: string;
  image?: string;
  name?: string;
  sizes?: string;
}) {
  const item = equipmentContext(id),
    asset = assetForEquipment(id);
  const source = image ?? asset?.illustration;
  const [failedSrc, setFailedSrc] = useState("");
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-control bg-background ${className}`}
    >
      {source && failedSrc !== source ? (
        <Image
          fill
          sizes={sizes}
          src={source}
          unoptimized={source.startsWith("data:")}
          alt={
            image
              ? `${name ?? "Equipment"} reference image`
              : item?.research
                ? asset?.model
                  ? `${item.name} Hi3D-generated model render`
                  : `${item.category} category illustration — not this product`
                : `${item!.name} conceptual illustration`
          }
          className={image ? "object-contain" : "object-cover"}
          onError={() => setFailedSrc(source)}
        />
      ) : (
        <div
          className="flex h-full flex-col items-center justify-center gap-1 p-1 text-muted"
          role="img"
          aria-label={
            item || name
              ? `${name ?? item?.name}: image unavailable`
              : "Imported model: thumbnail not stored"
          }
        >
          <Box size={22} aria-hidden="true" />
          <span className="text-caption text-center">
            {item || name ? "No image" : "Imported model"}
          </span>
        </div>
      )}
    </div>
  );
}
