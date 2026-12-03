import { ARPreparation } from "@/features/planning/ar-preparation";
import Link from "next/link";
import { GlbUpload } from "@/features/create/glb-upload";
export const metadata = { title: "Import 3D model" };
export default function Page() { return <><p className="eyebrow">Your equipment, in your space</p><h1 className="text-h1 font-semibold">Import a 3D model</h1><p className="mt-4 max-w-xl leading-relaxed text-muted">Bring a GLB from your supplier or Hi3D. Explore the model and view it in your room on a supported phone.</p><ARPreparation/><GlbUpload/><div className="mt-8 flex flex-wrap gap-4"><Link href="/space-fit" className="secondary">Check your space</Link><Link href="/equipment" className="secondary">Browse equipment</Link></div><p className="mt-4 text-small text-muted">AR is a free-scale visualisation, not a calibrated measurement. Enter confirmed physical dimensions separately when checking your space.</p></>; }
