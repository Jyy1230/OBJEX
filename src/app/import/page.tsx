import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Box, Download, Upload } from "lucide-react";
import { ARPreparation } from "@/features/planning/ar-preparation";
import { EquipmentMeasurements } from "@/features/planning/workspace";
import { GlbUpload } from "@/features/create/glb-upload";
import { chairSample, equipmentContext, contextPath } from "@/features/planning/assets";
export const metadata={title:"Import 3D model"};
async function Workspace({searchParams}: {searchParams:Promise<{equipment?:string|string[]}>}) {
  const item=equipmentContext((await searchParams).equipment);
  return <div className="mx-auto max-w-3xl"><Link href={item?`/equipment/${item.id}`:"/equipment"} className="mb-3 inline-flex min-h-11 items-center gap-2 text-small text-accent"><ArrowLeft size={17}/>{item?item.name:"Equipment"}</Link><h1 className="text-h1 font-semibold">Import a 3D model</h1><p className="mt-2 mb-5 text-small text-muted">{item?`For your plan: ${item.name}. Import a model that matches this equipment.`:"Bring your model. Picture it at home."}</p><div className="mb-5 grid gap-3 sm:grid-cols-2"><Link href={contextPath("/preview",item?.id)} className="secondary justify-start"><Box size={19}/><span>Try {chairSample.name}<span className="mt-1 block text-caption font-normal text-muted">{chairSample.description}</span></span></Link><a href="#model-import" className="secondary justify-start"><Upload size={19}/>Import your own model</a></div><ol className="mb-5 grid grid-cols-3 gap-3 text-caption text-muted">{[{Icon:Box,text:"Generate on Hi3D"},{Icon:Download,text:"Download GLB"},{Icon:Upload,text:"Import in RUANG"}].map(({Icon,text})=><li key={text} className="flex items-center gap-2"><Icon size={17} className="shrink-0 text-accent"/>{text}</li>)}</ol><div id="model-import" className="scroll-mt-6"><GlbUpload key={item?.id??"custom"} equipmentId={item?.id}/></div>{item&&<EquipmentMeasurements id={item.id}/>}<ARPreparation/></div>;
}
export default function Page(props:{searchParams:Promise<{equipment?:string|string[]}>}) {return <Suspense fallback={<p role="status">Loading model import…</p>}><Workspace {...props}/></Suspense>;}
