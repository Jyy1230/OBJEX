import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ARPreparation } from "@/features/planning/ar-preparation";
import { GlbUpload } from "@/features/create/glb-upload";
export const metadata={title:"Import 3D model"};
export default function Page() {return <div className="mx-auto max-w-3xl"><Link href="/equipment" className="mb-3 inline-flex min-h-11 items-center gap-2 text-small text-accent"><ArrowLeft size={17}/>Equipment</Link><h1 className="text-h1 font-semibold">Import a 3D model</h1><p className="mt-2 mb-5 text-small text-muted">Bring your model. Picture it at home.</p><ol className="mb-5 flex justify-between gap-2 text-caption text-muted">{["Import","Preview & AR","Check space"].map((label,index)=><li key={label} className="flex items-center gap-2"><span className="step-number">{index+1}</span>{label}</li>)}</ol><GlbUpload/><ARPreparation/></div>;}
