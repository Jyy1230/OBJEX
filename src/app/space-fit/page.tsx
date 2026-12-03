import { Suspense } from "react";
import { SpaceCheck } from "@/features/planning/workspace";
import { validId } from "@/features/spatial/store";
export const metadata={title:"Check your space"};
async function Workspace({searchParams}: {searchParams:Promise<{equipment?:string|string[]}>}) {const id=(await searchParams).equipment;return <SpaceCheck initialEquipmentId={validId(id)?id:undefined}/>;}
export default function Page(props:{searchParams:Promise<{equipment?:string|string[]}>}) {return <Suspense fallback={<p role="status">Loading space check…</p>}><Workspace {...props}/></Suspense>;}
