"use client";
import Image from "next/image";
import { Box } from "lucide-react";
import { useState } from "react";
import { assetForEquipment, equipmentContext } from "./assets";
export function EquipmentThumbnail({id,className="h-20 w-20"}: {id:string;className?:string}) {
  const item=equipmentContext(id),asset=assetForEquipment(id);const [failedSrc,setFailedSrc]=useState("");
  return <div className={`relative shrink-0 overflow-hidden rounded-control bg-background ${className}`}>{asset&&failedSrc!==asset.illustration?<Image fill sizes="100px" src={asset.illustration} alt={`${item!.name} conceptual illustration`} className="object-contain" onError={()=>setFailedSrc(asset.illustration)}/>:<div className="flex h-full flex-col items-center justify-center gap-1 p-1 text-muted" role="img" aria-label={item?`${item.name}: image unavailable`:"Imported model: thumbnail not stored"}><Box size={22} aria-hidden="true"/><span className="text-[10px] text-center">{item?"No image":"Imported model"}</span></div>}</div>;
}
