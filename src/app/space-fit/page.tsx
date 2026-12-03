import { Suspense } from "react";
import { SpaceCheck } from "@/features/planning/workspace";
import { equipmentContext } from "@/features/planning/assets";
export const metadata={title:"Check your space"};
async function Workspace({searchParams}: {searchParams:Promise<{equipment?:string|string[]}>}) {return <SpaceCheck initialEquipmentId={equipmentContext((await searchParams).equipment)?.id}/>;}
export default function Page(props:{searchParams:Promise<{equipment?:string|string[]}>}) {return <Suspense fallback={<p role="status">Loading space check…</p>}><Workspace {...props}/></Suspense>;}
