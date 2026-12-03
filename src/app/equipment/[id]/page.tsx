import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { equipment, findEquipment } from "@/features/planning/catalogue";
import { EquipmentActions } from "@/features/planning/workspace";
import { primaryActionClass } from "@/components/ui/button";
export function generateStaticParams() { return equipment.map(({id})=>({id})); }
export async function generateMetadata({params}: {params: Promise<{id:string}>}) { const item = findEquipment((await params).id); return { title: item?.name ?? "Equipment" }; }
export default async function Page({params}: {params: Promise<{id:string}>}) {
  const item = findEquipment((await params).id); if (!item) notFound();
  return <><Link href="/equipment" className="secondary mb-8">← Equipment</Link><div className="grid gap-8 md:grid-cols-2"><Image src={`/illustrations/${item.image}.svg`} width={500} height={340} alt={`${item.name} conceptual illustration`} className="w-full rounded-card"/><div><p className="eyebrow">{item.category} · Example equipment</p><h1 className="text-h1 font-semibold">{item.name}</h1><p className="mt-4 leading-relaxed text-muted">{item.description}</p><p className="mt-6 text-small text-muted">Width / depth / height: not supplied. Source / checked on: not supplied. Price and availability: unknown. No verified supplier. Illustration only; no matching 3D asset is bundled.</p><EquipmentActions id={item.id}/></div></div><section className="panel mt-8"><h2 className="text-h2 font-semibold">See your equipment in 3D</h2><p className="my-4 text-muted">Import the matching GLB supplied by your supplier or exported from Hi3D. We never substitute the sample chair for this equipment.</p><Link className={primaryActionClass} href="/import">Import a matching model</Link><Link className="secondary ml-2 mt-2" href="/preview">Open sample chair viewer</Link></section></>;
}
